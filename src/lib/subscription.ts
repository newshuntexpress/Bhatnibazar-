import type { Timestamp } from 'firebase/firestore';
import type { Shop } from './types';

export const DEFAULT_TRIAL_DAYS = 90;

export interface SubscriptionPlan {
  planId: string;
  nameEnglish: string;
  nameHindi: string;
  durationDays: number;
  priceInr: number;
  description: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentSettings {
  settingId: 'payment';
  upiId: string;
  merchantName: string;
  adminWhatsapp: string;
  trialDays: number;
  freePlanEnabled?: boolean;
  freePlanLabel?: string;
  updatedAt?: Timestamp;
}

export type UpiPaymentMethod = 'gpay' | 'phonepe' | 'upi_qr';
export type PaymentStatus = 'pending' | 'verified' | 'rejected';

export interface SubscriptionPayment {
  paymentId: string;
  shopId: string;
  ownerUid: string;
  shopName: string;
  ownerName: string;
  shopWhatsapp: string;
  planId: string;
  planName: string;
  durationDays: number;
  amountInr: number;
  paymentMethod: UpiPaymentMethod;
  utrNumber: string;
  status: PaymentStatus;
  adminNote: string;
  activatedValidUntil: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    planId: 'plan-3-months',
    nameEnglish: '3 Months Pack',
    nameHindi: '3 महीने पैक',
    durationDays: 90,
    priceInr: 299,
    description: 'Full shop listing, products, WhatsApp & map calls for 90 days.',
    isActive: true,
    displayOrder: 1,
  },
  {
    planId: 'plan-6-months',
    nameEnglish: '6 Months Pack',
    nameHindi: '6 महीने पैक',
    durationDays: 180,
    priceInr: 499,
    description: 'Save more with 6 months uninterrupted storefront validity.',
    isActive: true,
    displayOrder: 2,
  },
  {
    planId: 'plan-12-months',
    nameEnglish: '1 Year Pack',
    nameHindi: '1 साल पैक',
    durationDays: 365,
    priceInr: 899,
    description: 'Best value annual pack with priority renewal reminders.',
    isActive: true,
    displayOrder: 3,
  },
];

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  settingId: 'payment',
  upiId: '',
  merchantName: 'Bhatni Bazar',
  adminWhatsapp: '',
  trialDays: DEFAULT_TRIAL_DAYS,
  freePlanEnabled: false,
  freePlanLabel: 'Free Plan — Continue Free',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toDateSafe(ts?: Timestamp | null): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (typeof (ts as unknown as { seconds?: number }).seconds === 'number') {
    return new Date((ts as unknown as { seconds: number }).seconds * 1000);
  }
  return null;
}

export interface ShopValidityInfo {
  validUntil: Date;
  daysLeft: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  isTrial: boolean;
  planLabel: string;
}

export function computeShopValidity(shop: Shop): ShopValidityInfo {
  const nowMs = Date.now();
  const explicitExpiry = toDateSafe(shop.validUntil);
  const created = toDateSafe(shop.createdAt);

  // Backwards-compatible: existing shops without validUntil receive 90 days from creation
  const validUntil =
    explicitExpiry ||
    (created ? new Date(created.getTime() + DEFAULT_TRIAL_DAYS * DAY_MS) : new Date(nowMs + DEFAULT_TRIAL_DAYS * DAY_MS));

  const diffMs = validUntil.getTime() - nowMs;
  const daysLeft = Math.ceil(diffMs / DAY_MS);
  const isExpired = diffMs <= 0;
  const isExpiringSoon = !isExpired && daysLeft <= 7;
  const isTrial = !shop.planType || shop.planType === 'free_trial';
  const planLabel = shop.planName || (isTrial ? '3-Month Free Trial' : 'Active Pack');

  return {
    validUntil,
    daysLeft: isExpired ? 0 : daysLeft,
    isExpired,
    isExpiringSoon,
    isTrial,
    planLabel,
  };
}

export function computeExtendedValidUntil(currentValidUntil: Timestamp | undefined | null, durationDays: number): Date {
  const nowMs = Date.now();
  const existingDate = toDateSafe(currentValidUntil);
  const baseMs = existingDate && existingDate.getTime() > nowMs ? existingDate.getTime() : nowMs;
  return new Date(baseMs + durationDays * DAY_MS);
}

export function formatDateIN(date: Date, lang: 'hi' | 'en'): string {
  return date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function buildUpiUri(params: {
  upiId: string;
  merchantName: string;
  amountInr: number;
  note: string;
  scheme?: UpiPaymentMethod;
}): string {
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.merchantName.trim() || 'Bhatni Bazar',
    am: params.amountInr.toFixed(2),
    cu: 'INR',
    tn: params.note.trim().slice(0, 60),
  }).toString();

  if (params.scheme === 'gpay') return `tez://upi/pay?${query}`;
  if (params.scheme === 'phonepe') return `phonepe://pay?${query}`;
  return `upi://pay?${query}`;
}

export function isValidUpiId(upiId: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test(upiId.trim());
}

export function isValidUtr(utr: string): boolean {
  return /^[a-zA-Z0-9]{8,30}$/.test(utr.trim());
}

export function buildRenewalConfirmedMessage(params: {
  shopName: string;
  ownerName: string;
  planName: string;
  amountInr: number;
  utrNumber: string;
  validUntil: Date;
}): string {
  const dateStr = formatDateIN(params.validUntil, 'hi');
  return [
    `Namaste ${params.ownerName} ji,`,
    `Bhatni Bazar par aapka pack renew/active ho gaya hai!`,
    ``,
    `Dukan: ${params.shopName}`,
    `Pack: ${params.planName}`,
    `Amount: ₹${params.amountInr}`,
    `UTR: ${params.utrNumber}`,
    `Nayi Validity: ${dateStr} tak`,
    ``,
    `Dhanyawad!`,
    `- Bhatni Bazar Team`,
  ].join('\n');
}

export function buildRenewalReminderMessage(params: {
  shopName: string;
  ownerName: string;
  validUntil: Date;
  isExpired: boolean;
  daysLeft: number;
  appOrigin?: string;
}): string {
  const dateStr = formatDateIN(params.validUntil, 'hi');
  const dashboardUrl = `${params.appOrigin || (typeof window !== 'undefined' ? window.location.origin : '')}/dashboard`;
  return [
    `Namaste ${params.ownerName} ji,`,
    params.isExpired
      ? `Aapki dukan "${params.shopName}" ka Bhatni Bazar pack ${dateStr} ko khatm ho chuka hai.`
      : `Aapki dukan "${params.shopName}" ka Bhatni Bazar pack ${params.daysLeft} din baad (${dateStr}) khatm hone wala hai.`,
    `Apni dukan aur products live rakhne ke liye abhi Google Pay, PhonePe ya QR Code se renew karein:`,
    dashboardUrl,
    ``,
    `- Bhatni Bazar Team`,
  ].join('\n');
}

export function buildPaymentProofMessage(params: {
  shopName: string;
  ownerName: string;
  planName: string;
  amountInr: number;
  utrNumber: string;
  method: UpiPaymentMethod;
}): string {
  const methodLabel =
    params.method === 'gpay' ? 'Google Pay' : params.method === 'phonepe' ? 'PhonePe' : 'UPI QR';
  return [
    `Namaste Bhatni Bazar Admin,`,
    `Maine apni dukan ka renewal payment kar diya hai:`,
    `Dukan: ${params.shopName}`,
    `Malik: ${params.ownerName}`,
    `Pack: ${params.planName}`,
    `Amount: ₹${params.amountInr}`,
    `Mode: ${methodLabel}`,
    `UTR: ${params.utrNumber}`,
    `Kripya pack verify karke active kar dein.`,
  ].join('\n');
}
