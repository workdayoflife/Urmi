import {
  ArrowLeft,
  Check,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BRAND_CONFIG,
  calculateItemPrice,
  formatINR,
  formatWeightLabel,
  getProductById,
  type CartItem,
  type CheckoutCustomerForm,
  type OrderJsonPayload,
} from '../shared/catalog';
import {
  ALLOWED_SCREENSHOT_MIME_TYPES,
  buildUpiPaymentUri,
  type CustomerFormErrors,
  formatIndianMobileWithCountryCode,
  generateOrderId,
  isValidUtr,
  MAX_SCREENSHOT_BYTES,
  normalizePinCode,
  normalizeUtr,
  validateCustomerForm,
} from '../shared/validation';
import { buildWhatsAppClickToChatUrl } from '../shared/whatsapp';

export interface ReadyOrderSubmission {
  order: OrderJsonPayload;
  whatsappUrl: string;
  whatsappMessage: string;
}

interface CheckoutViewProps {
  items: CartItem[];
  onBackToShop: () => void;
  onOrderReady: (submission: ReadyOrderSubmission) => void;
}

const INITIAL_FORM: CheckoutCustomerForm = {
  name: '',
  mobile: '',
  alternateMobile: '',
  houseStreet: '',
  address: '',
  village: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
  landmark: '',
  deliveryInstructions: '',
};

export function CheckoutView({
  items,
  onBackToShop,
  onOrderReady,
}: CheckoutViewProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<CheckoutCustomerForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<CustomerFormErrors>({});

  const [orderId, setOrderId] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrNumber, setUtrNumber] = useState('');
  const [utrError, setUtrError] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<string>('');
  const [screenshotError, setScreenshotError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resolvedItems = useMemo(() => {
    return items
      .map((item) => {
        const product = getProductById(item.productId);
        if (!product) return null;
        return {
          productId: product.id,
          productName: product.name,
          quantityKg: item.quantityKg,
          unitPrice: product.pricePerKg,
          priceDisplay: product.priceDisplay,
          totalPrice: calculateItemPrice(product, item.quantityKg),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [items]);

  const totalAmount = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [resolvedItems]
  );

  const upiUri = useMemo(() => {
    if (!orderId || totalAmount <= 0) return '';
    return buildUpiPaymentUri(orderId, totalAmount);
  }, [orderId, totalAmount]);

  // Generate dynamic UPI QR code whenever step 2 is active and orderId/amount change
  useEffect(() => {
    if (step !== 2 || !upiUri) return;
    let cancelled = false;
    setQrError('');

    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#26190F',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setQrError('Unable to generate QR preview. Please pay directly using the UPI ID below.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [step, upiUri]);

  // Revoke object URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (screenshotPreviewUrl) {
        URL.revokeObjectURL(screenshotPreviewUrl);
      }
    };
  }, [screenshotPreviewUrl]);

  const handleFieldChange = (field: keyof CheckoutCustomerForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleContinueToPayment = (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateCustomerForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0];
      const element = document.getElementById(`checkout-${firstErrorField}`);
      element?.focus();
      return;
    }

    if (!orderId) {
      setOrderId(generateOrderId());
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(BRAND_CONFIG.merchantUpiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = BRAND_CONFIG.merchantUpiId;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedUpi(true);
        window.setTimeout(() => setCopiedUpi(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleScreenshotChange = (event: ChangeEvent<HTMLInputElement>) => {
    setScreenshotError('');
    const file = event.target.files?.[0];
    if (!file) return;

    if (
      !ALLOWED_SCREENSHOT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_SCREENSHOT_MIME_TYPES)[number]
      )
    ) {
      setScreenshotError('Please upload a JPG, PNG, or WebP payment screenshot.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_SCREENSHOT_BYTES) {
      setScreenshotError('Screenshot must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    if (screenshotPreviewUrl) {
      URL.revokeObjectURL(screenshotPreviewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    setScreenshotFile(file);
    setScreenshotPreviewUrl(previewUrl);
  };

  const handleRemoveScreenshot = () => {
    if (screenshotPreviewUrl) {
      URL.revokeObjectURL(screenshotPreviewUrl);
    }
    setScreenshotFile(null);
    setScreenshotPreviewUrl('');
    setScreenshotError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmitOrder = (event: FormEvent) => {
    event.preventDefault();

    // Re-validate customer delivery fields before generating the WhatsApp message
    const customerValidationErrors = validateCustomerForm(form);
    if (Object.keys(customerValidationErrors).length > 0) {
      setErrors(customerValidationErrors);
      setStep(1);
      return;
    }

    let hasError = false;
    const cleanedUtr = normalizeUtr(utrNumber);
    if (!isValidUtr(cleanedUtr)) {
      setUtrError('Enter a valid UPI Transaction ID / UTR Number (6 to 40 letters or digits).');
      hasError = true;
    } else {
      setUtrError('');
    }

    if (!screenshotFile) {
      setScreenshotError('Please upload your UPI payment screenshot before submitting your order.');
      hasError = true;
    } else {
      setScreenshotError('');
    }

    if (hasError || !screenshotFile) return;

    const finalOrderId = orderId || generateOrderId();
    const orderPayload: OrderJsonPayload = {
      orderId: finalOrderId,
      customer: {
        name: form.name.trim(),
        mobile: formatIndianMobileWithCountryCode(form.mobile),
        ...(form.alternateMobile.trim()
          ? { alternateMobile: formatIndianMobileWithCountryCode(form.alternateMobile) }
          : {}),
        address: form.address.trim(),
        houseStreet: form.houseStreet.trim(),
        village: form.village.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        state: form.state.trim(),
        pincode: normalizePinCode(form.pincode),
        landmark: form.landmark.trim(),
        ...(form.deliveryInstructions.trim()
          ? { deliveryInstructions: form.deliveryInstructions.trim() }
          : {}),
      },
      items: resolvedItems.map((item) => ({
        productName: item.productName,
        quantityKg: item.quantityKg,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      totalAmount,
      shipping: 'Free',
      payment: {
        method: 'UPI',
        upiId: BRAND_CONFIG.merchantUpiId,
        utrNumber: cleanedUtr,
        screenshot: screenshotFile.name,
        status: 'Pending Verification',
      },
      delivery: {
        estimatedDays: BRAND_CONFIG.estimatedDeliveryText,
        status: 'Pending Confirmation',
      },
    };

    const { url: whatsappUrl, message: whatsappMessage } =
      buildWhatsAppClickToChatUrl(orderPayload);

    // Trigger WhatsApp Click-to-Chat via a user-gesture anchor click (supports mobile app & WhatsApp Web)
    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Immediately show Order Ready screen with a direct clickable WhatsApp link (handles popup blockers gracefully)
    onOrderReady({
      order: orderPayload,
      whatsappUrl,
      whatsappMessage,
    });
  };

  if (resolvedItems.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-semibold text-earth-900">
          No items selected for checkout
        </h1>
        <p className="mt-2 text-sm text-earth-600">
          Select a homemade laddoo or Khas Khas pack from our store to begin your order.
        </p>
        <button
          type="button"
          onClick={onBackToShop}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-earth-800 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-earth-900"
        >
          Return to Store
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Top navigation & progress steps */}
      <div className="mb-8 flex flex-col gap-4 border-b border-cream-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={step === 2 ? () => setStep(1) : onBackToShop}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-earth-600 transition-colors hover:text-earth-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{step === 2 ? 'Edit Delivery Details' : 'Continue Shopping'}</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-semibold text-earth-900 sm:text-3xl">
            {step === 1 ? 'Delivery Details' : 'Direct UPI Payment'}
          </h1>
        </div>

        <ol className="flex items-center gap-3 text-xs font-semibold sm:text-sm">
          <li className={step === 1 ? 'text-earth-900' : 'text-sage-700'}>
            1. Delivery Details
          </li>
          <li aria-hidden="true" className="text-earth-400">
            /
          </li>
          <li className={step === 2 ? 'text-earth-900' : 'text-earth-400'}>
            2. UPI QR &amp; Screenshot
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Column */}
        <div className="lg:col-span-7">
          {step === 1 ? (
            <form
              onSubmit={handleContinueToPayment}
              noValidate
              className="rounded-xl border border-cream-200 bg-white p-5 sm:p-7"
            >
              <h2 className="font-display text-lg font-semibold text-earth-900">
                Where should we deliver your laddoos?
              </h2>
              <p className="mt-1 text-xs text-earth-600">
                All fields marked with * are required for safe doorstep delivery.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    placeholder="e.g. Ananya Sharma"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-mobile"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Mobile Number *
                  </label>
                  <div className="mt-1.5 flex min-h-11 w-full overflow-hidden rounded-lg border border-cream-300 bg-cream-50/50 focus-within:border-sage-600 focus-within:bg-white">
                    <span
                      aria-hidden="true"
                      className="flex shrink-0 items-center border-r border-cream-300 bg-cream-100/80 px-3 text-sm font-semibold text-earth-800 tabular-nums select-none"
                    >
                      +91
                    </span>
                    <input
                      id="checkout-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={14}
                      value={form.mobile}
                      onChange={(e) => handleFieldChange('mobile', e.target.value)}
                      aria-invalid={Boolean(errors.mobile)}
                      placeholder="10-digit mobile number"
                      className="min-h-11 w-full bg-transparent px-3.5 py-2.5 text-sm text-earth-900 tabular-nums placeholder:text-earth-400 focus:outline-none"
                    />
                  </div>
                  {errors.mobile && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.mobile}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-alternateMobile"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Alternate Mobile (Optional)
                  </label>
                  <div className="mt-1.5 flex min-h-11 w-full overflow-hidden rounded-lg border border-cream-300 bg-cream-50/50 focus-within:border-sage-600 focus-within:bg-white">
                    <span
                      aria-hidden="true"
                      className="flex shrink-0 items-center border-r border-cream-300 bg-cream-100/80 px-3 text-sm font-semibold text-earth-800 tabular-nums select-none"
                    >
                      +91
                    </span>
                    <input
                      id="checkout-alternateMobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={14}
                      value={form.alternateMobile}
                      onChange={(e) => handleFieldChange('alternateMobile', e.target.value)}
                      aria-invalid={Boolean(errors.alternateMobile)}
                      placeholder="Optional backup number"
                      className="min-h-11 w-full bg-transparent px-3.5 py-2.5 text-sm text-earth-900 tabular-nums placeholder:text-earth-400 focus:outline-none"
                    />
                  </div>
                  {errors.alternateMobile && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {errors.alternateMobile}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-houseStreet"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    House Number / Street *
                  </label>
                  <input
                    id="checkout-houseStreet"
                    type="text"
                    required
                    value={form.houseStreet}
                    onChange={(e) => handleFieldChange('houseStreet', e.target.value)}
                    aria-invalid={Boolean(errors.houseStreet)}
                    placeholder="Flat / House No., Building, Street Name"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.houseStreet && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.houseStreet}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Full Address *
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    value={form.address}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                    aria-invalid={Boolean(errors.address)}
                    placeholder="Colony, Sector, Area, or complete postal address"
                    className="mt-1.5 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.address && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.address}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-village"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Village / Town *
                  </label>
                  <input
                    id="checkout-village"
                    type="text"
                    required
                    value={form.village}
                    onChange={(e) => handleFieldChange('village', e.target.value)}
                    aria-invalid={Boolean(errors.village)}
                    placeholder="Village or Town"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.village && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.village}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    aria-invalid={Boolean(errors.city)}
                    placeholder="e.g. Indore"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-district"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    District *
                  </label>
                  <input
                    id="checkout-district"
                    type="text"
                    required
                    value={form.district}
                    onChange={(e) => handleFieldChange('district', e.target.value)}
                    aria-invalid={Boolean(errors.district)}
                    placeholder="District"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.district && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.district}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-state"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    State *
                  </label>
                  <input
                    id="checkout-state"
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    aria-invalid={Boolean(errors.state)}
                    placeholder="e.g. Madhya Pradesh"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-pincode"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    PIN Code *
                  </label>
                  <input
                    id="checkout-pincode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    required
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) =>
                      handleFieldChange('pincode', e.target.value.replace(/[^\d]/g, '').slice(0, 6))
                    }
                    aria-invalid={Boolean(errors.pincode)}
                    placeholder="6-digit PIN code"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 tabular-nums placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-xs font-medium text-red-700">{errors.pincode}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-landmark"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Landmark (Optional)
                  </label>
                  <input
                    id="checkout-landmark"
                    type="text"
                    value={form.landmark}
                    onChange={(e) => handleFieldChange('landmark', e.target.value)}
                    placeholder="Near school, park, or temple"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-deliveryInstructions"
                    className="block text-xs font-semibold text-earth-800"
                  >
                    Delivery Instructions (Optional)
                  </label>
                  <input
                    id="checkout-deliveryInstructions"
                    type="text"
                    value={form.deliveryInstructions}
                    onChange={(e) => handleFieldChange('deliveryInstructions', e.target.value)}
                    placeholder="Preferred call timing or gate instructions"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-earth-900 placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-6 flex min-h-12 w-full items-center justify-center rounded-lg bg-earth-800 px-6 py-3 text-sm font-semibold text-cream-50 transition-colors hover:bg-earth-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth-800"
              >
                Continue to UPI Payment ({formatINR(totalAmount)})
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitOrder} noValidate className="space-y-6">
              {/* Step 2A: Dynamic UPI QR Payment Box */}
              <div className="rounded-xl border border-cream-200 bg-white p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-200 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-earth-900">
                      Pay via Direct UPI QR
                    </h2>
                    <p className="mt-1 text-xs text-earth-600">
                      Scan with PhonePe, Google Pay, Paytm, or any UPI app.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block text-xs text-earth-500">Order Reference</span>
                    <span className="font-mono text-xs font-semibold text-earth-900">
                      {orderId}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                  {/* Dynamic QR Image */}
                  <div className="flex flex-col items-center rounded-xl border border-cream-200 bg-cream-50 p-4">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`UPI payment QR code for ${BRAND_CONFIG.name} order ${orderId} of ${formatINR(totalAmount)}`}
                        className="h-52 w-52 rounded-md bg-white p-1.5"
                      />
                    ) : (
                      <div className="flex h-52 w-52 flex-col items-center justify-center rounded-md bg-white p-4 text-center text-xs text-earth-600">
                        <QrCode className="mb-2 h-8 w-8 text-earth-400" aria-hidden="true" />
                        <span>{qrError || 'Generating payment QR...'}</span>
                      </div>
                    )}
                    <p className="mt-2.5 text-center text-xs font-semibold text-earth-800 tabular-nums">
                      Pay Exact Amount: {formatINR(totalAmount)}
                    </p>
                  </div>

                  {/* UPI Details + Copy Button + Instructions */}
                  <div className="flex-1 space-y-4">
                    <div className="rounded-lg border border-cream-200 bg-cream-50 p-3.5">
                      <span className="block text-xs font-medium text-earth-500">
                        Merchant UPI ID
                      </span>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-earth-900 break-all">
                          {BRAND_CONFIG.merchantUpiId}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-xs font-semibold text-earth-800 whitespace-nowrap transition-colors hover:bg-cream-100 focus-visible:outline-2 focus-visible:outline-sage-600"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-sage-600" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy UPI ID</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between rounded-lg border border-sage-200 bg-sage-50 px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-sage-800">
                        Total Payable Amount
                      </span>
                      <span className="text-lg font-bold text-sage-800 tabular-nums">
                        {formatINR(totalAmount)}
                      </span>
                    </div>

                    <ol className="space-y-1.5 text-xs leading-relaxed text-earth-700 list-decimal pl-4">
                      <li>Open your UPI app and scan the QR code (or pay to {BRAND_CONFIG.merchantUpiId}).</li>
                      <li>Verify the exact amount ({formatINR(totalAmount)}) and complete your manual payment.</li>
                      <li>Save a screenshot of the payment receipt showing the UTR / Transaction ID.</li>
                      <li>Enter the UTR number and upload your screenshot below to submit your order.</li>
                    </ol>

                    {upiUri && (
                      <a
                        href={upiUri}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-earth-800/20 bg-cream-100 px-4 py-2 text-xs font-semibold text-earth-900 transition-colors hover:bg-cream-200 sm:hidden"
                      >
                        Open Installed UPI App
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2B: UTR + Payment Screenshot Upload */}
              <div className="rounded-xl border border-cream-200 bg-white p-5 sm:p-7">
                <h2 className="font-display text-xl font-semibold text-earth-900">
                  Upload Payment Proof
                </h2>
                <p className="mt-1 text-xs text-earth-600">
                  Both UTR / Transaction ID and payment screenshot are required before submitting.
                </p>

                <div className="mt-5 space-y-5">
                  <div>
                    <label
                      htmlFor="checkout-utr"
                      className="block text-xs font-semibold text-earth-800"
                    >
                      UPI Transaction ID / UTR Number *
                    </label>
                    <input
                      id="checkout-utr"
                      type="text"
                      required
                      value={utrNumber}
                      onChange={(e) => {
                        setUtrNumber(e.target.value);
                        if (utrError) setUtrError('');
                      }}
                      aria-invalid={Boolean(utrError)}
                      placeholder="e.g. 434012345678"
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 font-mono text-sm text-earth-900 placeholder:font-sans placeholder:text-earth-400 focus:border-sage-600 focus:bg-white focus:outline-none"
                    />
                    {utrError && (
                      <p className="mt-1 text-xs font-medium text-red-700">{utrError}</p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-earth-800">
                      Payment Screenshot (JPG, PNG, or WebP · Max 5 MB) *
                    </span>

                    <input
                      ref={fileInputRef}
                      id="checkout-screenshot"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleScreenshotChange}
                      className="sr-only"
                    />

                    {!screenshotFile ? (
                      <label
                        htmlFor="checkout-screenshot"
                        className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-earth-400/60 bg-cream-50 px-4 py-8 text-center transition-colors hover:border-sage-600 hover:bg-sage-50/50"
                      >
                        <Upload className="h-6 w-6 text-earth-600" aria-hidden="true" />
                        <span className="mt-2.5 text-sm font-semibold text-earth-900">
                          Tap to upload payment screenshot
                        </span>
                        <span className="mt-1 text-xs text-earth-600">
                          Accepted formats: JPG, PNG, WebP
                        </span>
                      </label>
                    ) : (
                      <div className="mt-2 rounded-xl border border-cream-200 bg-cream-50 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-earth-700 min-w-0">
                            <ImageIcon className="h-4 w-4 shrink-0 text-sage-700" aria-hidden="true" />
                            <span className="truncate font-medium">{screenshotFile.name}</span>
                            <span className="shrink-0 text-earth-500 tabular-nums">
                              ({(screenshotFile.size / 1024).toFixed(0)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemoveScreenshot}
                            className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-earth-700 hover:bg-cream-200"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>

                        {screenshotPreviewUrl && (
                          <div className="mt-3 overflow-hidden rounded-lg border border-cream-200 bg-white">
                            <img
                              src={screenshotPreviewUrl}
                              alt="Preview of uploaded UPI payment screenshot"
                              className="mx-auto max-h-72 w-auto object-contain"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {screenshotError && (
                      <p className="mt-1.5 text-xs font-medium text-red-700">{screenshotError}</p>
                    )}
                  </div>

                  {/* Honest verification & WhatsApp Click-to-Chat notice */}
                  <div className="flex items-start gap-2.5 rounded-lg border border-cream-200 bg-cream-50 p-3.5 text-xs leading-relaxed text-earth-700">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-sage-700"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-semibold text-earth-900">
                        Payment Status: Pending Verification.
                      </strong>{' '}
                      Clicking Submit Order opens WhatsApp with your complete order message
                      prefilled. Simply press Send and attach your payment screenshot in the chat
                      to confirm. Estimated delivery is {BRAND_CONFIG.estimatedDeliveryText}.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-sage-600 px-6 py-3 text-sm font-semibold text-cream-50 transition-colors hover:bg-sage-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Submit Order</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Right Column: Sticky Order Summary */}
        <aside className="rounded-xl border border-cream-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-earth-900">
            Order Summary
          </h2>

          <ul className="mt-4 divide-y divide-cream-200">
            {resolvedItems.map((item) => (
              <li
                key={item.productId}
                className="flex items-start justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-earth-900">{item.productName}</p>
                  <p className="mt-0.5 text-xs text-earth-600 tabular-nums">
                    {formatWeightLabel(item.quantityKg)} ({item.priceDisplay ?? `${formatINR(item.unitPrice)}/KG`})
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-earth-900 tabular-nums">
                  {formatINR(item.totalPrice)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-cream-200 pt-4 text-sm">
            <div className="flex items-center justify-between text-earth-600">
              <span>Shipping</span>
              <span className="font-semibold text-sage-700">Free</span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-earth-900">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatINR(totalAmount)}</span>
            </div>
          </div>

          {step === 2 && (
            <div className="mt-5 border-t border-cream-200 pt-4 text-xs leading-relaxed text-earth-600">
              <p className="font-semibold text-earth-900">Delivering to</p>
              <p className="mt-1 text-earth-800">{form.name}</p>
              <p className="tabular-nums">{formatIndianMobileWithCountryCode(form.mobile)}</p>
              <p className="mt-1">
                {form.houseStreet}, {form.address}, {form.village}, {form.city}, {form.district},{' '}
                {form.state} — {form.pincode}
              </p>
              {form.landmark.trim() && <p className="mt-0.5">Landmark: {form.landmark}</p>}
            </div>
          )}

          <p className="mt-5 border-t border-cream-200 pt-4 text-xs leading-relaxed text-earth-500">
            Freshly prepared in small homemade batches. Delivery takes{' '}
            {BRAND_CONFIG.estimatedDeliveryText}.
          </p>
        </aside>
      </div>
    </section>
  );
}
