import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageCircle,
  QrCode,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { buildWhatsAppLink, generateDocId } from '../lib/geo';
import { submitSubscriptionPayment } from '../lib/firestoreService';
import {
  buildPaymentProofMessage,
  buildRenewalConfirmedMessage,
  buildUpiUri,
  computeShopValidity,
  formatDateIN,
  isValidUpiId,
  isValidUtr,
  type PaymentSettings,
  type SubscriptionPayment,
  type SubscriptionPlan,
  type UpiPaymentMethod,
} from '../lib/subscription';
import type { Shop } from '../lib/types';

interface Props {
  shop: Shop;
  ownerUid: string;
  plans: SubscriptionPlan[];
  settings: PaymentSettings;
  payments: SubscriptionPayment[];
  onPaymentSubmitted: () => Promise<void>;
}

export function SubscriptionRenewPanel({
  shop,
  ownerUid,
  plans,
  settings,
  payments,
  onPaymentSubmitted,
}: Props) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const validity = useMemo(() => computeShopValidity(shop), [shop]);
  const freePlanMode = Boolean(settings.freePlanEnabled);
  const [expanded, setExpanded] = useState(
    !freePlanMode && (validity.isExpired || validity.isExpiringSoon)
  );
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.planId || '');
  const [method, setMethod] = useState<UpiPaymentMethod>('gpay');
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<{
    planName: string;
    amountInr: number;
    utrNumber: string;
    method: UpiPaymentMethod;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (freePlanMode) {
      setExpanded(false);
    } else if (validity.isExpired) {
      setExpanded(true);
    }
  }, [freePlanMode, validity.isExpired]);

  useEffect(() => {
    if (!plans.length) return;
    if (!plans.some((p) => p.planId === selectedPlanId)) {
      setSelectedPlanId(plans[0].planId);
    }
  }, [plans, selectedPlanId]);

  const selectedPlan = plans.find((p) => p.planId === selectedPlanId) || plans[0] || null;
  const isSelectedPlanFree = Boolean(selectedPlan && selectedPlan.priceInr === 0);
  const hasValidUpi = Boolean(settings.upiId && isValidUpiId(settings.upiId));

  const noteText = selectedPlan
    ? `BhatniBazar ${shop.shopName.slice(0, 20)} ${selectedPlan.durationDays}d`
    : 'BhatniBazar Renewal';

  const qrUri = useMemo(() => {
    if (!hasValidUpi || !selectedPlan || selectedPlan.priceInr <= 0) return '';
    return buildUpiUri({
      upiId: settings.upiId,
      merchantName: settings.merchantName || 'Bhatni Bazar',
      amountInr: selectedPlan.priceInr,
      note: noteText,
      scheme: 'upi_qr',
    });
  }, [hasValidUpi, selectedPlan, settings.upiId, settings.merchantName, noteText]);

  const gpayUri = useMemo(() => {
    if (!hasValidUpi || !selectedPlan || selectedPlan.priceInr <= 0) return '';
    return buildUpiUri({
      upiId: settings.upiId,
      merchantName: settings.merchantName || 'Bhatni Bazar',
      amountInr: selectedPlan.priceInr,
      note: noteText,
      scheme: 'gpay',
    });
  }, [hasValidUpi, selectedPlan, settings.upiId, settings.merchantName, noteText]);

  const phonepeUri = useMemo(() => {
    if (!hasValidUpi || !selectedPlan || selectedPlan.priceInr <= 0) return '';
    return buildUpiUri({
      upiId: settings.upiId,
      merchantName: settings.merchantName || 'Bhatni Bazar',
      amountInr: selectedPlan.priceInr,
      note: noteText,
      scheme: 'phonepe',
    });
  }, [hasValidUpi, selectedPlan, settings.upiId, settings.merchantName, noteText]);

  useEffect(() => {
    if (!expanded || isSelectedPlanFree || !qrUri || !canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      qrUri,
      {
        width: 210,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#14532D',
          light: '#FFFFFF',
        },
      },
      () => {
        // non-fatal render error handled gracefully by fallback UI
      }
    );
  }, [expanded, isSelectedPlanFree, qrUri]);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    const cleanUtr = utr.trim().replace(/\s+/g, '');
    if (!isValidUtr(cleanUtr)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही 8–30 अक्षर/अंक वाला UPI UTR / Reference नंबर दर्ज करें।'
          : 'Enter a valid 8–30 character alphanumeric UPI UTR / Reference number.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const paymentId = generateDocId('pay');
      await submitSubscriptionPayment({
        paymentId,
        shopId: shop.shopId,
        ownerUid,
        shopName: shop.shopName.slice(0, 100),
        ownerName: shop.ownerName.slice(0, 80),
        shopWhatsapp: shop.whatsapp.slice(0, 15),
        planId: selectedPlan.planId,
        planName: (lang === 'hi' ? selectedPlan.nameHindi : selectedPlan.nameEnglish).slice(0, 80),
        durationDays: selectedPlan.durationDays,
        amountInr: selectedPlan.priceInr,
        paymentMethod: method,
        utrNumber: cleanUtr,
      });
      setLastSubmitted({
        planName: lang === 'hi' ? selectedPlan.nameHindi : selectedPlan.nameEnglish,
        amountInr: selectedPlan.priceInr,
        utrNumber: cleanUtr,
        method,
      });
      setUtr('');
      showToast(
        lang === 'hi'
          ? 'पेमेंट विवरण सबमिट हो गया! वेरीफाई होते ही पैक एक्टिव और WhatsApp मैसेज मिल जाएगा।'
          : 'Payment submitted! Once verified, your pack activates and you get a WhatsApp confirmation.',
        'success'
      );
      await onPaymentSubmitted();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const hasPendingPayment = payments.some((p) => p.status === 'pending');

  const bannerTone = freePlanMode
    ? 'bg-[#ECFDF3] border-[#86EFAC] text-[#14532D]'
    : validity.isExpired
    ? 'bg-red-50 border-red-300 text-red-950'
    : validity.isExpiringSoon
    ? 'bg-amber-50 border-amber-300 text-amber-950'
    : 'bg-[#ECFDF3] border-[#BBF7D0] text-[#14532D]';

  return (
    <section className="space-y-4">
      {/* Validity Status Card */}
      <div className={`rounded-3xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${bannerTone}`}>
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/90 border border-black/5 shadow-sm flex items-center justify-center shrink-0">
            {freePlanMode ? (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            ) : validity.isExpired ? (
              <AlertTriangle className="w-5 h-5 text-red-600" />
            ) : validity.isExpiringSoon ? (
              <Clock className="w-5 h-5 text-amber-600" />
            ) : (
              <CalendarCheck className="w-5 h-5 text-[#16A34A]" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-base sm:text-lg">
                {freePlanMode
                  ? lang === 'hi'
                    ? 'फ्री प्लान चालू है — बिना पेमेंट जारी रखें'
                    : 'Free Plan Active — Continue Free'
                  : validity.isExpired
                  ? lang === 'hi'
                    ? 'आपकी वैलिडिटी समाप्त हो गई है — अभी रिन्यू करें'
                    : 'Your shop validity has expired — Renew now'
                  : validity.isTrial
                  ? lang === 'hi'
                    ? '3 महीने का फ्री ट्रायल सक्रिय है'
                    : '3-Month Free Trial Active'
                  : lang === 'hi'
                  ? 'आपका पैक सक्रिय है'
                  : 'Subscription Pack Active'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-lg bg-white/80 border border-black/10 text-xs font-bold tabular-nums">
                {freePlanMode
                  ? lang === 'hi'
                    ? 'FREE ₹0'
                    : 'FREE ₹0'
                  : validity.isExpired
                  ? lang === 'hi'
                    ? 'समाप्त'
                    : 'Expired'
                  : lang === 'hi'
                  ? `${validity.daysLeft} दिन बाकी`
                  : `${validity.daysLeft} days left`}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm opacity-90">
              {freePlanMode ? (
                <>
                  {settings.freePlanLabel ||
                    (lang === 'hi'
                      ? 'एडमिन ने सभी दुकानों के लिए फ्री प्लान जारी रखा है — अभी कोई भुगतान आवश्यक नहीं है।'
                      : 'Admin has enabled Continue Free Plan — no renewal payment is required right now.')}
                </>
              ) : (
                <>
                  {validity.planLabel} ·{' '}
                  {lang === 'hi' ? 'वैध तिथि:' : 'Valid until:'}{' '}
                  <strong>{formatDateIN(validity.validUntil, lang)}</strong>
                </>
              )}
            </p>
            {hasPendingPayment && !freePlanMode && (
              <p className="mt-1.5 text-xs font-semibold text-amber-800">
                {lang === 'hi'
                  ? '⏳ आपका पेमेंट वेरिफिकेशन के लिए लंबित है। एडमिन वेरिफाई करते ही पैक एक्टिव हो जाएगा।'
                  : 'Your submitted payment is awaiting admin verification.'}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer whitespace-nowrap ${
            freePlanMode
              ? 'btn-3d-soft'
              : validity.isExpired
              ? 'btn-3d-danger'
              : 'btn-3d-primary'
          }`}
        >
          {expanded
            ? lang === 'hi'
              ? freePlanMode
                ? 'प्लान छुपाएं'
                : 'पेमेंट बॉक्स छुपाएं'
              : freePlanMode
              ? 'Hide Plans'
              : 'Hide Payment Panel'
            : freePlanMode
            ? lang === 'hi'
              ? 'प्लान विवरण देखें'
              : 'View Plans'
            : validity.isExpired
            ? lang === 'hi'
              ? 'अभी भुगतान करें'
              : 'Pay & Renew Now'
            : lang === 'hi'
            ? 'पैक रिन्यू / बढ़ाएं'
            : 'Renew / Extend Pack'}
        </button>
      </div>

      {/* Expanded Payment Options (Plans + GPay + PhonePe + Dynamic QR + UTR) */}
      {expanded && (
        <div className="surface-3d rounded-3xl p-5 sm:p-6 space-y-6">
          {/* Plan Picker */}
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg text-[#142019] flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#16A34A]" />
              {lang === 'hi' ? '1. रिन्यूअल पैक चुनें' : '1. Choose a Renewal Pack'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {plans.map((p) => {
                const active = selectedPlan?.planId === p.planId;
                return (
                  <button
                    key={p.planId}
                    type="button"
                    onClick={() => setSelectedPlanId(p.planId)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-[#14532D] bg-[#ECFDF3] shadow-[0_4px_0_#14532D]'
                        : 'border-[#DCE5DE] bg-white hover:border-[#16A34A]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[#142019]">
                        {lang === 'hi' ? p.nameHindi : p.nameEnglish}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#FEF9C3] text-[#14532D] tabular-nums">
                        {p.durationDays}d
                      </span>
                    </div>
                    <div className="mt-2 font-display font-extrabold text-2xl text-[#14532D] tabular-nums flex items-center gap-2">
                      <span>{p.priceInr === 0 ? 'FREE' : `₹${p.priceInr}`}</span>
                      {p.priceInr === 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800">
                          ₹0
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#4B5B51] line-clamp-2">{p.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Methods & Dynamic QR (or Free Plan Notice when price is ₹0) */}
          {selectedPlan && isSelectedPlanFree ? (
            <div className="p-6 rounded-2xl bg-[#ECFDF3] border-2 border-[#86EFAC] text-[#14532D] space-y-2">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
                <h3 className="font-display font-bold text-base sm:text-lg">
                  {lang === 'hi'
                    ? 'FREE प्लान (₹0) — कोई UPI पेमेंट आवश्यक नहीं है'
                    : 'FREE Plan (₹0) — No UPI payment required'}
                </h3>
              </div>
              <p className="text-xs sm:text-sm opacity-90">
                {lang === 'hi'
                  ? 'यह प्लान पूरी तरह फ्री (₹0) है, इसलिए QR कोड या Google Pay/PhonePe भुगतान की आवश्यकता नहीं है। एडमिन आपकी दुकान की वैलिडिटी +90 दिन फ्री बढ़ा सकते हैं या फ्री प्लान मोड चालू रख सकते हैं।'
                  : 'This plan is completely free (₹0), so no QR code or Google Pay/PhonePe payment is required. The admin can extend your shop validity for free or keep Continue Free Plan enabled.'}
              </p>
              {settings.adminWhatsapp && (
                <a
                  href={buildWhatsAppLink(
                    settings.adminWhatsapp,
                    `Namaste! My shop "${shop.shopName}" (${shop.ownerName}) is requesting free plan renewal for "${
                      lang === 'hi' ? selectedPlan.nameHindi : selectedPlan.nameEnglish
                    }" (${selectedPlan.durationDays} days - FREE ₹0).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d-primary inline-flex items-center justify-center gap-2 mt-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4 text-[#FACC15]" />
                  <span>
                    {lang === 'hi'
                      ? 'WhatsApp पर फ्री रिन्यूअल अनुरोध भेजें'
                      : 'Request Free Renewal on WhatsApp'}
                  </span>
                </a>
              )}
            </div>
          ) : (
            selectedPlan && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left: QR Code */}
              <div className="p-5 rounded-2xl bg-[#F5F7F5] border border-[#DCE5DE] text-center space-y-3">
                <div className="flex items-center justify-center gap-2 font-display font-bold text-sm text-[#142019]">
                  <QrCode className="w-4 h-4 text-[#14532D]" />
                  <span>
                    {lang === 'hi'
                      ? `₹${selectedPlan.priceInr} के लिए UPI QR कोड स्कैन करें`
                      : `Scan UPI QR to pay ₹${selectedPlan.priceInr}`}
                  </span>
                </div>

                {hasValidUpi ? (
                  <>
                    <div className="inline-block p-3 rounded-2xl bg-white border border-[#DCE5DE] shadow-sm">
                      <canvas ref={canvasRef} className="block mx-auto" />
                    </div>
                    <div className="text-xs text-[#4B5B51] space-y-1">
                      <div className="font-semibold text-[#142019]">{settings.merchantName || 'Bhatni Bazar'}</div>
                      <div className="font-bold text-[#14532D] tabular-nums">
                        {lang === 'hi' ? 'कुल राशि:' : 'Amount:'} ₹{selectedPlan.priceInr} ({selectedPlan.durationDays}{' '}
                        {lang === 'hi' ? 'दिन' : 'days'})
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm space-y-1">
                    <p className="font-bold">
                      {lang === 'hi'
                        ? 'एडमिन ने अभी UPI ID सेट नहीं की है।'
                        : 'Admin has not configured a UPI ID yet.'}
                    </p>
                    <p>
                      {lang === 'hi'
                        ? 'Admin Panel → Subscriptions में UPI ID सेव होते ही यहाँ ऑटोमेटिक QR कोड दिखने लगेगा।'
                        : 'As soon as the admin saves a UPI ID in Admin Panel → Subscriptions, the live QR code and payment buttons appear here automatically.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Right: Google Pay / PhonePe / UTR Proof Form */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-display font-bold text-base text-[#142019] flex items-center gap-2 mb-3">
                    <Wallet className="w-4 h-4 text-[#14532D]" />
                    {lang === 'hi' ? '2. Google Pay / PhonePe से भुगतान करें' : '2. Pay via Google Pay or PhonePe'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {hasValidUpi ? (
                      <>
                        <a
                          href={gpayUri}
                          onClick={() => setMethod('gpay')}
                          className="btn-3d-primary flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold whitespace-nowrap"
                        >
                          <Smartphone className="w-4 h-4 text-[#FACC15]" />
                          <span>Google Pay · ₹{selectedPlan.priceInr}</span>
                        </a>
                        <a
                          href={phonepeUri}
                          onClick={() => setMethod('phonepe')}
                          className="btn-3d-accent flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold whitespace-nowrap"
                        >
                          <Smartphone className="w-4 h-4" />
                          <span>PhonePe · ₹{selectedPlan.priceInr}</span>
                        </a>
                        <a
                          href={qrUri}
                          onClick={() => setMethod('upi_qr')}
                          className="btn-3d-soft sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap"
                        >
                          <QrCode className="w-4 h-4 text-[#14532D]" />
                          <span>
                            {lang === 'hi'
                              ? 'अन्य UPI ऐप से भुगतान करें (Paytm / BHIM)'
                              : 'Pay with Any UPI App (Paytm / BHIM)'}
                          </span>
                        </a>
                      </>
                    ) : (
                      <p className="sm:col-span-2 text-xs text-[#4B5B51]">
                        {lang === 'hi'
                          ? 'Google Pay / PhonePe बटन UPI ID सेट होने के बाद सक्रिय हो जाएंगे।'
                          : 'Google Pay and PhonePe buttons unlock once the admin adds a UPI ID.'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit UTR */}
                <form onSubmit={handleSubmitPayment} className="p-4 rounded-2xl bg-white border border-[#DCE5DE] space-y-3">
                  <h4 className="font-display font-semibold text-sm text-[#142019]">
                    {lang === 'hi'
                      ? '3. भुगतान के बाद UTR / Reference नंबर दर्ज करें'
                      : '3. Submit UPI UTR / Reference ID after payment'}
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {(['gpay', 'phonepe', 'upi_qr'] as UpiPaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold cursor-pointer ${
                          method === m ? 'btn-3d-primary' : 'btn-3d-soft'
                        }`}
                      >
                        {m === 'gpay' ? 'Google Pay' : m === 'phonepe' ? 'PhonePe' : 'UPI QR'}
                      </button>
                    ))}
                  </div>
                  <input
                    required
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 30))}
                    placeholder={lang === 'hi' ? '12 अंकों का UTR / Ref ID दर्ज करें' : 'Enter 12-digit UTR / Ref ID'}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-3d-fresh w-full min-h-[44px] rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? lang === 'hi'
                        ? 'सबमिट हो रहा है...'
                        : 'Submitting...'
                      : lang === 'hi'
                      ? 'पेमेंट सबमिट करें और पैक एक्टिव कराएं'
                      : 'Submit Payment & Request Activation'}
                  </button>
                </form>

                {lastSubmitted && settings.adminWhatsapp && (
                  <a
                    href={buildWhatsAppLink(
                      settings.adminWhatsapp,
                      buildPaymentProofMessage({
                        shopName: shop.shopName,
                        ownerName: shop.ownerName,
                        planName: lastSubmitted.planName,
                        amountInr: lastSubmitted.amountInr,
                        utrNumber: lastSubmitted.utrNumber,
                        method: lastSubmitted.method,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-primary w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold"
                  >
                    <MessageCircle className="w-4 h-4 text-[#FACC15]" />
                    <span>
                      {lang === 'hi'
                        ? 'WhatsApp पर पेमेंट प्रूफ एडमिन को भेजें'
                        : 'Send Payment Proof on WhatsApp'}
                    </span>
                  </a>
                )}
              </div>
            </div>
            )
          )}

          {/* Payment History */}
          {payments.length > 0 && (
            <div className="pt-4 border-t border-[#DCE5DE]">
              <h4 className="font-display font-semibold text-sm text-[#142019] mb-2.5">
                {lang === 'hi' ? 'भुगतान इतिहास' : 'Payment History'}
              </h4>
              <div className="space-y-2">
                {payments.slice(0, 5).map((p) => {
                  const activeDate =
                    p.activatedValidUntil && typeof p.activatedValidUntil.toDate === 'function'
                      ? p.activatedValidUntil.toDate()
                      : null;
                  return (
                    <div
                      key={p.paymentId}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F5F7F5] border border-[#DCE5DE] text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#142019]">{p.planName}</span> · ₹{p.amountInr} ·{' '}
                        <span className="font-mono text-[#4B5B51]">UTR: {p.utrNumber}</span>
                        {activeDate && (
                          <span className="ml-2 text-[#14532D] font-semibold">
                            → {formatDateIN(activeDate, lang)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold capitalize ${
                            p.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : p.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status === 'verified' && <CheckCircle2 className="w-3 h-3" />}
                          {p.status}
                        </span>
                        {p.status === 'verified' && activeDate && shop.whatsapp && (
                          <a
                            href={buildWhatsAppLink(
                              shop.whatsapp,
                              buildRenewalConfirmedMessage({
                                shopName: shop.shopName,
                                ownerName: shop.ownerName,
                                planName: p.planName,
                                amountInr: p.amountInr,
                                utrNumber: p.utrNumber,
                                validUntil: activeDate,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#14532D] font-semibold underline"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
