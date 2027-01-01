export const REGEX = {
  id: /^[a-zA-Z0-9_-]+$/,
  slug: /^[a-z0-9-]+$/,
  phone: /^[0-9+-]+$/,
  pincode: /^[1-9][0-9]{5}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

export function sanitizePhone(input: string): string {
  return input.replace(/[^\d+]/g, '').slice(0, 15);
}

export function isValidPincode(pin: string): boolean {
  return REGEX.pincode.test(pin.trim());
}

export function isValidPhone(phone: string): boolean {
  const cleaned = sanitizePhone(phone);
  return cleaned.length >= 10 && cleaned.length <= 15 && REGEX.phone.test(cleaned);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 120 && REGEX.email.test(trimmed);
}

export function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function isShopCurrentlyOpen(isOpenFlag: boolean, openingTime: string, closingTime: string): boolean {
  if (!isOpenFlag) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [openH, openM] = openingTime.split(':').map(Number);
  const [closeH, closeM] = closingTime.split(':').map(Number);
  if ([openH, openM, closeH, closeM].some((n) => Number.isNaN(n))) return isOpenFlag;
  const start = openH * 60 + openM;
  const end = closeH * 60 + closeM;
  if (end <= start) return currentMinutes >= start || currentMinutes <= end;
  return currentMinutes >= start && currentMinutes <= end;
}

export function calculateProfileCompletion(shop: {
  shopName?: string;
  bannerUrl?: string;
  photoUrls?: string[];
  description?: string;
  whatsapp?: string;
  phone?: string;
  pincode?: string;
  openingTime?: string;
  closingTime?: string;
  address?: string;
}): number {
  const checks = [
    Boolean(shop.shopName && shop.shopName.length >= 2),
    Boolean(shop.address && shop.address.length >= 5),
    Boolean(shop.pincode && isValidPincode(shop.pincode)),
    Boolean(shop.phone && isValidPhone(shop.phone)),
    Boolean(shop.whatsapp && isValidPhone(shop.whatsapp)),
    Boolean(shop.openingTime && shop.closingTime),
    Boolean(shop.description && shop.description.length >= 15),
    Boolean(shop.bannerUrl),
    Boolean(shop.photoUrls && shop.photoUrls.length > 0),
  ];
  const score = checks.filter(Boolean).length;
  return Math.round((score / checks.length) * 100);
}

export function formatFirestoreSaveError(err: unknown, lang: 'hi' | 'en', fallback?: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  let metaTag = '';
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      operationType?: string;
      path?: string | null;
      authInfo?: { emailVerified?: boolean | null };
    };
    if (parsed && typeof parsed.error === 'string') {
      detail = parsed.error;
    }
    const collection = parsed?.path ? parsed.path.split('/')[0] : '';
    const op = parsed?.operationType || '';
    const parts: string[] = [];
    if (op || collection) parts.push(`${op} ${collection}`.trim());
    if (parsed?.authInfo && parsed.authInfo.emailVerified === false) {
      parts.push('email not verified');
    }
    if (parts.length > 0) metaTag = ` (${parts.join(', ')})`;
  } catch {
    // Plain error message
  }

  const lower = detail.toLowerCase();
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return lang === 'hi'
      ? `बदलाव सहेजने की अनुमति नहीं मिली${metaTag}। कृपया अपना ईमेल सत्यापित करें, लॉग आउट करके दोबारा लॉगिन करें और सभी फ़ील्ड सही से भरें।`
      : `Permission denied while saving changes${metaTag}. Please verify your email, sign in again, and make sure all fields are valid.`;
  }
  if (lower.includes('offline') || lower.includes('network')) {
    return lang === 'hi'
      ? 'इंटरनेट कनेक्शन कमजोर है। कृपया दोबारा कोशिश करें।'
      : 'Network error while saving. Please check your connection and try again.';
  }
  return detail || fallback || (lang === 'hi' ? 'सहेजने में समस्या आई।' : 'Failed to save changes.');
}

