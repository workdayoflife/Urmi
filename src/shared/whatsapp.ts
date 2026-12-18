import { BRAND_CONFIG, formatINR, formatWeightLabel, type OrderJsonPayload } from './catalog';

export function getBusinessWhatsappDigits(): string {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_WHATSAPP_NUMBER
      ? String(import.meta.env.VITE_WHATSAPP_NUMBER)
      : BRAND_CONFIG.adminWhatsappDigits;

  const digits = configured.replace(/[^\d]/g, '');
  if (/^\d{10}$/.test(digits)) {
    return `91${digits}`;
  }
  return /^\d{11,15}$/.test(digits) ? digits : BRAND_CONFIG.adminWhatsappDigits;
}

export function buildWhatsAppOrderMessage(order: OrderJsonPayload): string {
  const itemLines = order.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.productName}\n   Pack: ${formatWeightLabel(item.quantityKg)} — ${formatINR(item.totalPrice)}`
    )
    .join('\n');

  const addressParts = [
    order.customer.houseStreet,
    order.customer.address,
    order.customer.village,
    order.customer.city,
    order.customer.district,
    `${order.customer.state} - ${order.customer.pincode}`,
  ].filter(Boolean);

  const lines = [
    `Hello ${BRAND_CONFIG.name}! I would like to place an order.`,
    '',
    `*Order ID:* ${order.orderId}`,
    '',
    '*Customer Details*',
    `Name: ${order.customer.name}`,
    `Mobile: ${order.customer.mobile}`,
    order.customer.alternateMobile
      ? `Alternate Mobile: ${order.customer.alternateMobile}`
      : null,
    `Delivery Address: ${addressParts.join(', ')}`,
    order.customer.landmark ? `Landmark: ${order.customer.landmark}` : null,
    order.customer.deliveryInstructions
      ? `Order Notes: ${order.customer.deliveryInstructions}`
      : null,
    '',
    '*Order Items*',
    itemLines,
    '',
    `Shipping: ${order.shipping}`,
    `*Total Amount:* ${formatINR(order.totalAmount)}`,
    '',
    '*UPI Payment Details*',
    `UPI ID: ${order.payment.upiId}`,
    `UTR / Transaction ID: ${order.payment.utrNumber}`,
    `Payment Status: ${order.payment.status}`,
    '',
    'I have completed the UPI payment and am attaching my payment screenshot here for verification.',
  ].filter((line): line is string => line !== null);

  return lines.join('\n');
}

export function buildWhatsAppClickToChatUrl(order: OrderJsonPayload): {
  url: string;
  message: string;
  whatsappDigits: string;
} {
  const whatsappDigits = getBusinessWhatsappDigits();
  const message = buildWhatsAppOrderMessage(order);
  const url = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;
  return { url, message, whatsappDigits };
}
