import { BRAND_CONFIG, type CheckoutCustomerForm } from './catalog.ts';

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(raw: string): boolean {
  const normalized = normalizeIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function formatIndianMobileWithCountryCode(raw: string): string {
  const normalized = normalizeIndianMobile(raw);
  return normalized ? `+91 ${normalized}` : '';
}

export function normalizePinCode(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function isValidPinCode(raw: string): boolean {
  return /^\d{6}$/.test(normalizePinCode(raw));
}

export function normalizeUtr(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

export function isValidUtr(raw: string): boolean {
  const normalized = normalizeUtr(raw);
  return /^[A-Za-z0-9_-]{6,40}$/.test(normalized);
}

export function isValidOrderId(raw: string): boolean {
  return /^LBU-\d{8}-[A-Z0-9]{6}$/.test(raw.trim());
}

export function generateOrderId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = new Uint8Array(6);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `LBU-${y}${m}${d}-${suffix}`;
}

export function buildUpiPaymentUri(orderId: string, amountInr: number): string {
  const formattedAmount = amountInr.toFixed(2);
  const params = new URLSearchParams({
    pa: BRAND_CONFIG.merchantUpiId,
    pn: BRAND_CONFIG.name,
    am: formattedAmount,
    cu: 'INR',
    tn: `Order ${orderId}`,
    tr: orderId,
  });
  return `upi://pay?${params.toString()}`;
}

export type CustomerFormErrors = Partial<Record<keyof CheckoutCustomerForm, string>>;

export function validateCustomerForm(form: CheckoutCustomerForm): CustomerFormErrors {
  const errors: CustomerFormErrors = {};

  if (!form.name.trim() || form.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  } else if (form.name.trim().length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (!isValidIndianMobile(form.mobile)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }

  if (form.alternateMobile.trim() && !isValidIndianMobile(form.alternateMobile)) {
    errors.alternateMobile = 'Enter a valid 10-digit alternate mobile number, or leave blank.';
  }

  if (!form.houseStreet.trim() || form.houseStreet.trim().length < 2) {
    errors.houseStreet = 'Enter your house number, flat, or street name.';
  }

  if (!form.address.trim() || form.address.trim().length < 5) {
    errors.address = 'Enter your full delivery address.';
  }

  if (!form.village.trim() || form.village.trim().length < 2) {
    errors.village = 'Enter your village or town.';
  }

  if (!form.city.trim() || form.city.trim().length < 2) {
    errors.city = 'Enter your city.';
  }

  if (!form.district.trim() || form.district.trim().length < 2) {
    errors.district = 'Enter your district.';
  }

  if (!form.state.trim() || form.state.trim().length < 2) {
    errors.state = 'Enter your state.';
  }

  if (!isValidPinCode(form.pincode)) {
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  }

  return errors;
}

export const ALLOWED_SCREENSHOT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // 5 MB
