import { distanceBetween, geohashForLocation, geohashQueryBounds } from 'geofire-common';

// Default Bhatni town reference coordinates (used only as optional placeholder guidance in shop registration form)
export const BHATNI_DEFAULT_LAT = 26.3958;
export const BHATNI_DEFAULT_LNG = 83.9383;

export function computeGeohash(lat: number, lng: number): string {
  return geohashForLocation([lat, lng], 9);
}

export function getGeohashBounds(lat: number, lng: number, radiusKm: number): [string, string][] {
  return geohashQueryBounds([lat, lng], radiusKm * 1000);
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  return distanceBetween([lat1, lng1], [lat2, lng2]);
}

export function formatDistance(km: number, lang: 'hi' | 'en'): string {
  if (km < 1) {
    const meters = Math.max(50, Math.round(km * 1000));
    return lang === 'hi' ? `${meters} मी` : `${meters} m`;
  }
  const rounded = km.toFixed(1);
  return lang === 'hi' ? `${rounded} कि.मी.` : `${rounded} km`;
}

export function buildWhatsAppLink(whatsapp: string, message: string): string {
  const digits = whatsapp.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number, label?: string): string {
  const dest = `${lat},${lng}`;
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', dest);
  if (label) {
    url.searchParams.set('query', label);
  }
  return url.toString();
}

export function buildTelLink(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function createSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const safeBase = base.length >= 2 ? base.slice(0, 80) : 'shop';
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${safeBase}-${suffix}`;
}

export function generateDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now()}_${rand}`;
}

const SHOPKEEPER_ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Generates a short, human-readable unique shopkeeper ID like BB-7K3M9X. */
export function generateShopkeeperId(): string {
  let code = '';
  const bytes =
    typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function'
      ? crypto.getRandomValues(new Uint8Array(6))
      : null;
  for (let i = 0; i < 6; i++) {
    const val = bytes ? bytes[i] : Math.floor(Math.random() * 256);
    code += SHOPKEEPER_ID_ALPHABET[val % SHOPKEEPER_ID_ALPHABET.length];
  }
  return `BB-${code}`;
}

/**
 * Returns the persisted shopkeeper unique ID, or a deterministic fallback derived
 * from shopId for legacy shops created before shopkeeperId was introduced.
 */
export function getShopkeeperUniqueId(shop: { shopkeeperId?: string; shopId: string }): string {
  if (shop.shopkeeperId && shop.shopkeeperId.trim()) {
    return shop.shopkeeperId.trim().toUpperCase();
  }
  let hash = 2166136261;
  for (let i = 0; i < shop.shopId.length; i++) {
    hash ^= shop.shopId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = '';
  let n = hash >>> 0;
  for (let i = 0; i < 6; i++) {
    code += SHOPKEEPER_ID_ALPHABET[n % SHOPKEEPER_ID_ALPHABET.length];
    n = Math.floor(n / SHOPKEEPER_ID_ALPHABET.length) ^ ((hash >>> (i * 4)) & 0xff);
  }
  return `BB-${code}`;
}
