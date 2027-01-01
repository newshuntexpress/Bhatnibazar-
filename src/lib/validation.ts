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
