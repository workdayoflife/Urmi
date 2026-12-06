import {
  BRAND_CONFIG,
  formatINR,
  getProductById,
  isValidQuantityKg,
  type OrderJsonItem,
  type OrderJsonPayload,
} from '../shared/catalog.ts';
import {
  ALLOWED_SCREENSHOT_MIME_TYPES,
  generateOrderId,
  isValidIndianMobile,
  isValidOrderId,
  isValidPinCode,
  isValidUtr,
  MAX_SCREENSHOT_BYTES,
  normalizeIndianMobile,
  normalizePinCode,
  normalizeUtr,
} from '../shared/validation.ts';

export interface UploadedScreenshot {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  size: number;
}

export interface OrderSubmissionResult {
  status: number;
  body:
    | {
        accepted: true;
        order: OrderJsonPayload;
        whatsapp: {
          mediaId: string;
          imageMessageId: string;
          summaryMessageId: string;
        };
      }
    | {
        accepted: false;
        error: string;
      };
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function detectImageSignature(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function extensionForMime(mime: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function buildReadableOrderSummary(order: OrderJsonPayload): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.productName} — ${item.quantityKg} KG × ${formatINR(item.unitPrice)}/KG = ${formatINR(item.totalPrice)}`
    )
    .join('\n');

  const fullAddressParts = [
    order.customer.houseStreet,
    order.customer.address,
    order.customer.village,
    order.customer.city,
    order.customer.district,
    `${order.customer.state} - ${order.customer.pincode}`,
  ].filter(Boolean);

  const lines = [
    `*NEW ORDER — ${BRAND_CONFIG.name.toUpperCase()}*`,
    `Order ID: ${order.orderId}`,
    '',
    '*Customer Details*',
    `Name: ${order.customer.name}`,
    `Mobile: ${order.customer.mobile}`,
    order.customer.alternateMobile ? `Alt. Mobile: ${order.customer.alternateMobile}` : null,
    `Address: ${fullAddressParts.join(', ')}`,
    order.customer.landmark ? `Landmark: ${order.customer.landmark}` : null,
    order.customer.deliveryInstructions
      ? `Delivery Note: ${order.customer.deliveryInstructions}`
      : null,
    '',
    '*Items Ordered*',
    itemLines,
    '',
    `Shipping: ${order.shipping}`,
    `*Total Payable: ${formatINR(order.totalAmount)}*`,
    '',
    '*Payment Details*',
    `Method: ${order.payment.method} (${order.payment.upiId})`,
    `UTR / Transaction ID: ${order.payment.utrNumber}`,
    `Payment Status: ${order.payment.status}`,
    '',
    '*Delivery*',
    `Status: ${order.delivery.status}`,
    `Estimated Timeline: ${order.delivery.estimatedDays}`,
    '',
    '*Order JSON*',
    JSON.stringify(order),
  ].filter((line): line is string => line !== null);

  return lines.join('\n').slice(0, 4090);
}

interface WhatsAppEnvConfig {
  accessToken: string;
  phoneNumberId: string;
  adminNumber: string;
  apiVersion: string;
}

function readWhatsAppConfig(): { config?: WhatsAppEnvConfig; error?: string } {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const rawAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || BRAND_CONFIG.adminWhatsappDigits).trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();

  if (!accessToken || !phoneNumberId) {
    return {
      error:
        'WhatsApp order notifications are not configured on the server yet. Please set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in server environment variables.',
    };
  }

  if (!/^\d{5,25}$/.test(phoneNumberId)) {
    return { error: 'Server configuration error: invalid WHATSAPP_PHONE_NUMBER_ID.' };
  }

  const adminNumber = rawAdmin.replace(/[^\d]/g, '');
  if (!/^\d{10,15}$/.test(adminNumber)) {
    return { error: 'Server configuration error: invalid WHATSAPP_ADMIN_NUMBER.' };
  }

  if (!/^v\d+\.\d+$/.test(apiVersion)) {
    return { error: 'Server configuration error: invalid WHATSAPP_API_VERSION.' };
  }

  return {
    config: {
      accessToken,
      phoneNumberId,
      adminNumber,
      apiVersion,
    },
  };
}

async function uploadMediaToWhatsApp(
  config: WhatsAppEnvConfig,
  screenshotBuffer: Buffer,
  detectedMime: 'image/jpeg' | 'image/png' | 'image/webp',
  orderId: string
): Promise<string> {
  const endpoint = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/media`;
  const formData = new FormData();
  const fileName = `${orderId.toLowerCase()}-payment.${extensionForMime(detectedMime)}`;
  const blob = new Blob([new Uint8Array(screenshotBuffer)], { type: detectedMime });

  formData.append('messaging_product', 'whatsapp');
  formData.append('type', detectedMime);
  formData.append('file', blob, fileName);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
    },
    body: formData,
  });

  const data = (await response.json().catch(() => null)) as {
    id?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !data?.id) {
    const apiMsg = data?.error?.message || `HTTP ${response.status}`;
    throw new Error(`WhatsApp media upload rejected (${apiMsg}).`);
  }

  return data.id;
}

async function sendWhatsAppMessage(
  config: WhatsAppEnvConfig,
  payload: Record<string, unknown>
): Promise<string> {
  const endpoint = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  } | null;

  const messageId = data?.messages?.[0]?.id;
  if (!response.ok || !messageId) {
    const apiMsg = data?.error?.message || `HTTP ${response.status}`;
    throw new Error(`WhatsApp message API rejected (${apiMsg}).`);
  }

  return messageId;
}

export async function processOrderSubmission(
  rawOrderJson: string,
  screenshot: UploadedScreenshot | null
): Promise<OrderSubmissionResult> {
  try {
    if (!screenshot || !screenshot.buffer || screenshot.buffer.length === 0) {
      return {
        status: 400,
        body: { accepted: false, error: 'Payment screenshot is required before submitting.' },
      };
    }

    if (screenshot.size > MAX_SCREENSHOT_BYTES || screenshot.buffer.length > MAX_SCREENSHOT_BYTES) {
      return {
        status: 400,
        body: { accepted: false, error: 'Payment screenshot must be 5 MB or smaller.' },
      };
    }

    if (
      !ALLOWED_SCREENSHOT_MIME_TYPES.includes(
        screenshot.mimeType as (typeof ALLOWED_SCREENSHOT_MIME_TYPES)[number]
      )
    ) {
      return {
        status: 400,
        body: { accepted: false, error: 'Screenshot must be a JPG, PNG, or WebP image.' },
      };
    }

    const detectedMime = detectImageSignature(screenshot.buffer);
    if (!detectedMime) {
      return {
        status: 400,
        body: {
          accepted: false,
          error: 'Invalid image file. Please upload a valid JPG, PNG, or WebP screenshot.',
        },
      };
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawOrderJson) as Record<string, unknown>;
    } catch {
      return {
        status: 400,
        body: { accepted: false, error: 'Invalid order submission payload.' },
      };
    }

    const rawCustomer = (parsed.customer ?? {}) as Record<string, unknown>;
    const rawItems = parsed.items;
    const rawPayment = (parsed.payment ?? {}) as Record<string, unknown>;

    const name = sanitizeText(rawCustomer.name, 100);
    const mobile = normalizeIndianMobile(sanitizeText(rawCustomer.mobile, 20));
    const alternateMobileRaw = sanitizeText(rawCustomer.alternateMobile, 20);
    const alternateMobile = alternateMobileRaw ? normalizeIndianMobile(alternateMobileRaw) : '';
    const houseStreet = sanitizeText(rawCustomer.houseStreet, 160);
    const address = sanitizeText(rawCustomer.address, 260);
    const village = sanitizeText(rawCustomer.village, 100);
    const city = sanitizeText(rawCustomer.city, 100);
    const district = sanitizeText(rawCustomer.district, 100);
    const state = sanitizeText(rawCustomer.state, 100);
    const pincode = normalizePinCode(sanitizeText(rawCustomer.pincode, 12));
    const landmark = sanitizeText(rawCustomer.landmark, 140);
    const deliveryInstructions = sanitizeText(rawCustomer.deliveryInstructions, 200);
    const utrNumber = normalizeUtr(sanitizeText(rawPayment.utrNumber, 50));

    if (name.length < 2) {
      return { status: 400, body: { accepted: false, error: 'Customer full name is required.' } };
    }
    if (!isValidIndianMobile(mobile)) {
      return {
        status: 400,
        body: { accepted: false, error: 'A valid 10-digit Indian mobile number is required.' },
      };
    }
    if (alternateMobile && !isValidIndianMobile(alternateMobile)) {
      return {
        status: 400,
        body: { accepted: false, error: 'Alternate mobile number must be a valid 10-digit number.' },
      };
    }
    if (houseStreet.length < 2 || address.length < 5) {
      return {
        status: 400,
        body: { accepted: false, error: 'Complete house/street and delivery address are required.' },
      };
    }
    if (village.length < 2 || city.length < 2 || district.length < 2 || state.length < 2) {
      return {
        status: 400,
        body: {
          accepted: false,
          error: 'Village/Town, City, District, and State are all required.',
        },
      };
    }
    if (!isValidPinCode(pincode)) {
      return { status: 400, body: { accepted: false, error: 'A valid 6-digit PIN code is required.' } };
    }
    if (!isValidUtr(utrNumber)) {
      return {
        status: 400,
        body: { accepted: false, error: 'A valid UPI Transaction ID / UTR Number is required.' },
      };
    }

    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 20) {
      return {
        status: 400,
        body: { accepted: false, error: 'At least one valid laddoo item is required.' },
      };
    }

    // Recompute authoritative pricing strictly from the server-side catalog
    const canonicalItems: OrderJsonItem[] = [];
    for (const entry of rawItems) {
      if (typeof entry !== 'object' || entry === null) {
        return { status: 400, body: { accepted: false, error: 'Invalid item entry in order.' } };
      }
      const itemRecord = entry as Record<string, unknown>;
      const productId = typeof itemRecord.productId === 'string' ? itemRecord.productId : '';
      const quantityKg = Number(itemRecord.quantityKg);

      const product = getProductById(productId);
      if (!product) {
        return { status: 400, body: { accepted: false, error: 'Unknown product selected.' } };
      }
      if (!isValidQuantityKg(quantityKg)) {
        return {
          status: 400,
          body: { accepted: false, error: 'Pack weight must be 1 KG, 3 KG, or 5 KG.' },
        };
      }

      canonicalItems.push({
        productName: product.name,
        quantityKg,
        unitPrice: product.pricePerKg,
        totalPrice: product.pricePerKg * quantityKg,
      });
    }

    const totalAmount = canonicalItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const requestedOrderId = sanitizeText(parsed.orderId, 40);
    const orderId = isValidOrderId(requestedOrderId) ? requestedOrderId : generateOrderId();

    const { config, error: configError } = readWhatsAppConfig();
    if (!config) {
      return {
        status: 503,
        body: {
          accepted: false,
          error: configError || 'WhatsApp Cloud API credentials are not configured.',
        },
      };
    }

    // 1. Upload temporary screenshot buffer directly to WhatsApp Cloud API Media endpoint
    const mediaId = await uploadMediaToWhatsApp(config, screenshot.buffer, detectedMime, orderId);

    // 2. Build the exact structured Order JSON payload (never persisted to disk or DB)
    const orderJson: OrderJsonPayload = {
      orderId,
      customer: {
        name,
        mobile,
        ...(alternateMobile ? { alternateMobile } : {}),
        address,
        houseStreet,
        village,
        city,
        district,
        state,
        pincode,
        landmark,
        ...(deliveryInstructions ? { deliveryInstructions } : {}),
      },
      items: canonicalItems,
      totalAmount,
      shipping: 'Free',
      payment: {
        method: 'UPI',
        upiId: BRAND_CONFIG.merchantUpiId,
        utrNumber,
        screenshot: `whatsapp-media:${mediaId}`,
        status: 'Pending Verification',
      },
      delivery: {
        estimatedDays: BRAND_CONFIG.estimatedDeliveryText,
        status: 'Pending Confirmation',
      },
    };

    // 3. Send payment screenshot attachment to Admin WhatsApp
    const imageCaption = [
      `Payment Screenshot — ${orderJson.orderId}`,
      `Customer: ${orderJson.customer.name} (${orderJson.customer.mobile})`,
      `Amount: ${formatINR(orderJson.totalAmount)}`,
      `UTR: ${orderJson.payment.utrNumber}`,
      `Status: ${orderJson.payment.status}`,
    ].join('\n');

    const imageMessageId = await sendWhatsAppMessage(config, {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: config.adminNumber,
      type: 'image',
      image: {
        id: mediaId,
        caption: imageCaption,
      },
    });

    // 4. Send separate readable order summary message (including structured order JSON)
    const summaryBody = buildReadableOrderSummary(orderJson);
    const summaryMessageId = await sendWhatsAppMessage(config, {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: config.adminNumber,
      type: 'text',
      text: {
        preview_url: false,
        body: summaryBody,
      },
    });

    return {
      status: 200,
      body: {
        accepted: true,
        order: orderJson,
        whatsapp: {
          mediaId,
          imageMessageId,
          summaryMessageId,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to send WhatsApp order notification right now.';
    return {
      status: 502,
      body: {
        accepted: false,
        error: `Order notification could not be confirmed by WhatsApp (${message}). Please try submitting again.`,
      },
    };
  } finally {
    // Discard temporary in-memory screenshot bytes immediately after processing
    if (screenshot?.buffer && screenshot.buffer.length > 0) {
      screenshot.buffer.fill(0);
    }
  }
}
