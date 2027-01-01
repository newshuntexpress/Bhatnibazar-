import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  MessageCircle,
  Save,
  Wallet,
  X,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import {
  extendShopFreePlanAdmin,
  rejectSubscriptionPaymentAdmin,
  savePaymentSettingsAdmin,
  verifyAndActivatePaymentAdmin,
} from '../../lib/firestoreService';
import { buildWhatsAppLink } from '../../lib/geo';
import {
  buildRenewalConfirmedMessage,
  buildRenewalReminderMessage,
  computeShopValidity,
  formatDateIN,
  isValidUpiId,
  type PaymentSettings,
  type SubscriptionPayment,
  type SubscriptionPlan,
} from '../../lib/subscription';
import type { Shop } from '../../lib/types';
import { SubscriptionPlansTab } from './SubscriptionPlansTab';

interface Props {
  shops: Shop[];
  plans: SubscriptionPlan[];
  payments: SubscriptionPayment[];
  settings: PaymentSettings;
  canEdit: boolean;
  onReload: () => Promise<void>;
}

export function SubscriptionsTab({
  shops,
  plans,
  payments,
  settings,
  canEdit,
  onReload,
}: Props) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  // Payment settings form
  const [upiId, setUpiId] = useState(settings.upiId || '');
  const [merchantName, setMerchantName] = useState(settings.merchantName || 'Bhatni Bazar');
  const [adminWhatsapp, setAdminWhatsapp] = useState(settings.adminWhatsapp || '');
  const [trialDays, setTrialDays] = useState(String(settings.trialDays || 90));
  const [savingSettings, setSavingSettings] = useState(false);

  // Payment verification state
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [lastActivatedWa, setLastActivatedWa] = useState<{
    shopName: string;
    whatsapp: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    setUpiId(settings.upiId || '');
    setMerchantName(settings.merchantName || 'Bhatni Bazar');
    setAdminWhatsapp(settings.adminWhatsapp || '');
    setTrialDays(String(settings.trialDays || 90));
  }, [settings.upiId, settings.merchantName, settings.adminWhatsapp, settings.trialDays]);

  const shopsById = useMemo(() => {
    const map = new Map<string, Shop>();
    shops.forEach((s) => map.set(s.shopId, s));
    return map;
  }, [shops]);

  const sortedShopsValidity = useMemo(() => {
    return shops
      .map((shop) => ({ shop, validity: computeShopValidity(shop) }))
      .sort((a, b) => a.validity.validUntil.getTime() - b.validity.validUntil.getTime());
  }, [shops]);

  const pendingCount = payments.filter((p) => p.status === 'pending').length;

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const cleanUpi = upiId.trim();
    if (cleanUpi && !isValidUpiId(cleanUpi)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही UPI ID दर्ज करें (जैसे name@okhdfcbank या 9876543210@ybl)।'
          : 'Enter a valid UPI ID (e.g. name@okhdfcbank or 9876543210@ybl).',
        'error'
      );
      return;
    }
    const cleanWa = adminWhatsapp.replace(/[^\d+]/g, '').slice(0, 15);
    setSavingSettings(true);
    try {
      await savePaymentSettingsAdmin({
        settingId: 'payment',
        upiId: cleanUpi,
        merchantName: merchantName.trim() || 'Bhatni Bazar',
        adminWhatsapp: cleanWa,
        trialDays: Number(trialDays) || 90,
        freePlanEnabled: Boolean(settings.freePlanEnabled),
        freePlanLabel: settings.freePlanLabel || 'Free Plan — Continue Free',
      });
      showToast(
        lang === 'hi'
          ? 'UPI व WhatsApp सेटिंग्स सेव हो गईं! QR कोड अब लाइव है।'
          : 'UPI & WhatsApp settings saved. Dynamic QR codes are now live.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleVerifyPayment = async (payment: SubscriptionPayment) => {
    const shop = shopsById.get(payment.shopId);
    if (!shop) {
      showToast('Shop record not found for this payment.', 'error');
      return;
    }
    setVerifyingId(payment.paymentId);
    try {
      const newValidUntil = await verifyAndActivatePaymentAdmin(payment, shop, 'Verified via Admin Panel');
      const waUrl = buildWhatsAppLink(
        payment.shopWhatsapp || shop.whatsapp,
        buildRenewalConfirmedMessage({
          shopName: payment.shopName,
          ownerName: payment.ownerName,
          planName: payment.planName,
          amountInr: payment.amountInr,
          utrNumber: payment.utrNumber,
          validUntil: newValidUntil,
        })
      );
      setLastActivatedWa({
        shopName: payment.shopName,
        whatsapp: payment.shopWhatsapp || shop.whatsapp,
        url: waUrl,
      });
      showToast(
        lang === 'hi'
          ? `पैक एक्टिव हो गया (${formatDateIN(newValidUntil, 'hi')} तक)! नीचे से WhatsApp मैसेज भेजें।`
          : `Pack activated until ${formatDateIN(newValidUntil, 'en')}! Click Send WhatsApp below.`,
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRejectPayment = async (paymentId: string) => {
    try {
      await rejectSubscriptionPaymentAdmin(paymentId, 'UTR could not be verified');
      setConfirmRejectId(null);
      showToast(lang === 'hi' ? 'पेमेंट रिजेक्ट किया गया।' : 'Payment rejected.', 'info');
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reject failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Instant WhatsApp confirmation banner after activating a pack */}
      {lastActivatedWa && (
        <div className="p-4 rounded-2xl bg-[#ECFDF3] border border-[#16A34A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-[#14532D]">
            <strong>{lastActivatedWa.shopName}</strong>{' '}
            {lang === 'hi'
              ? 'का पैक एक्टिव हो गया है! अब एक क्लिक में दुकानदार को WhatsApp पर रिन्यूअल मैसेज भेजें:'
              : 'pack is now active! Send the renewal confirmation directly to the shopkeeper on WhatsApp:'}
          </div>
          <a
            href={lastActivatedWa.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d-fresh inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {lang === 'hi' ? 'WhatsApp मैसेज भेजें' : 'Send WhatsApp Confirmation'}
            </span>
          </a>
        </div>
      )}

      {/* 1. UPI & WhatsApp Payment Settings */}
      {canEdit && (
        <form onSubmit={handleSaveSettings} className="surface-3d rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#142019] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#14532D]" />
              <span>
                {lang === 'hi'
                  ? 'UPI QR और WhatsApp पेमेंट सेटिंग्स'
                  : 'UPI QR & WhatsApp Payment Settings'}
              </span>
            </h2>
            <span className="text-xs text-[#4B5B51]">
              {lang === 'hi'
                ? 'यहाँ सेट की गई UPI ID से ऑटोमेटिक QR कोड व GPay/PhonePe लिंक बनेंगे'
                : 'Used for Google Pay, PhonePe & live dynamic QR codes'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="UPI ID (e.g. bhatni@okicici)"
              className="h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm font-mono bg-white"
            />
            <input
              required
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Merchant Name"
              className="h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm bg-white"
            />
            <input
              value={adminWhatsapp}
              onChange={(e) => setAdminWhatsapp(e.target.value.replace(/[^\d+]/g, '').slice(0, 15))}
              placeholder="Admin WhatsApp (9876543210)"
              className="h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm tabular-nums bg-white"
            />
            <input
              type="number"
              min={7}
              max={365}
              value={trialDays}
              onChange={(e) => setTrialDays(e.target.value)}
              placeholder="Free Trial Days (90)"
              className="h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm tabular-nums bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="btn-3d-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#FACC15]" />
            <span>
              {savingSettings
                ? lang === 'hi'
                  ? 'सेव हो रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                ? 'पेमेंट सेटिंग्स सेव करें'
                : 'Save Payment Settings'}
            </span>
          </button>
        </form>
      )}

      {/* 2. Payment Verification Queue */}
      <div className="surface-3d rounded-3xl overflow-x-auto">
        <div className="p-4 sm:p-5 border-b border-[#DCE5DE] flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-base sm:text-lg text-[#142019]">
            {lang === 'hi'
              ? `भुगतान अनुरोध (${pendingCount} लंबित)`
              : `Renewal Payments (${pendingCount} pending)`}
          </h2>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5B51]">
            {lang === 'hi' ? 'अभी कोई भुगतान अनुरोध नहीं आया है।' : 'No renewal payment requests yet.'}
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#EEF3EF] text-xs font-semibold text-[#4B5B51] border-b border-[#DCE5DE]">
              <tr>
                <th className="p-4">Shop / Owner</th>
                <th className="p-4">Pack / Amount</th>
                <th className="p-4">Mode / UTR</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5DE]">
              {payments.map((p) => {
                const activeDate =
                  p.activatedValidUntil && typeof p.activatedValidUntil.toDate === 'function'
                    ? p.activatedValidUntil.toDate()
                    : null;
                const waUrl =
                  activeDate && p.shopWhatsapp
                    ? buildWhatsAppLink(
                        p.shopWhatsapp,
                        buildRenewalConfirmedMessage({
                          shopName: p.shopName,
                          ownerName: p.ownerName,
                          planName: p.planName,
                          amountInr: p.amountInr,
                          utrNumber: p.utrNumber,
                          validUntil: activeDate,
                        })
                      )
                    : '';

                return (
                  <tr key={p.paymentId}>
                    <td className="p-4">
                      <div className="font-semibold text-[#142019]">{p.shopName}</div>
                      <div className="text-xs text-[#4B5B51]">
                        {p.ownerName} · {p.shopWhatsapp}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-[#14532D]">₹{p.amountInr}</div>
                      <div className="text-xs text-[#4B5B51]">
                        {p.planName} ({p.durationDays}d)
                      </div>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="uppercase font-bold text-[#142019]">{p.paymentMethod}</div>
                      <div className="font-mono text-[#4B5B51]">{p.utrNumber}</div>
                    </td>
                    <td className="p-4 text-xs font-bold capitalize">
                      <span
                        className={
                          p.status === 'verified'
                            ? 'text-emerald-700'
                            : p.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }
                      >
                        {p.status}
                      </span>
                      {activeDate && (
                        <div className="text-[11px] font-normal text-[#4B5B51]">
                          {formatDateIN(activeDate, lang)}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {p.status === 'pending' && canEdit && (
                          <>
                            <button
                              type="button"
                              disabled={verifyingId === p.paymentId}
                              onClick={() => handleVerifyPayment(p)}
                              className="btn-3d-fresh inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{lang === 'hi' ? 'वेरीफाई व एक्टिव करें' : 'Verify & Activate'}</span>
                            </button>
                            {confirmRejectId === p.paymentId ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRejectPayment(p.paymentId)}
                                  className="btn-3d-danger px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  {lang === 'hi' ? 'पुष्टि करें' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRejectId(null)}
                                  className="btn-3d-soft px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                                >
                                  {lang === 'hi' ? 'नहीं' : 'No'}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRejectId(p.paymentId)}
                                className="btn-3d-danger p-1.5 rounded-lg cursor-pointer"
                                aria-label="Reject payment"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                        {p.status === 'verified' && waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-3d-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#FACC15]" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* 3. Shop Validity Monitor + WhatsApp Reminder */}
      <div className="surface-3d rounded-3xl overflow-x-auto">
        <div className="p-4 sm:p-5 border-b border-[#DCE5DE]">
          <h2 className="font-display font-bold text-base sm:text-lg text-[#142019]">
            {lang === 'hi' ? 'दुकानों की वैलिडिटी व WhatsApp रिमाइंडर' : 'Shop Validity & WhatsApp Reminders'}
          </h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EEF3EF] text-xs font-semibold text-[#4B5B51] border-b border-[#DCE5DE]">
            <tr>
              <th className="p-4">Shop</th>
              <th className="p-4">Plan</th>
              <th className="p-4">Valid Until</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">WhatsApp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DE]">
            {sortedShopsValidity.map(({ shop, validity }) => (
              <tr key={shop.shopId}>
                <td className="p-4">
                  <div className="font-semibold text-[#142019]">{shop.shopName}</div>
                  <div className="text-xs text-[#4B5B51]">
                    {shop.ownerName} · {shop.whatsapp}
                  </div>
                </td>
                <td className="p-4 text-xs text-[#4B5B51]">{validity.planLabel}</td>
                <td className="p-4 text-xs tabular-nums font-medium">
                  {formatDateIN(validity.validUntil, lang)}
                </td>
                <td className="p-4 text-xs font-bold">
                  <span
                    className={
                      validity.isExpired
                        ? 'text-red-700'
                        : validity.isExpiringSoon
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }
                  >
                    {validity.isExpired
                      ? lang === 'hi'
                        ? 'समाप्त'
                        : 'Expired'
                      : lang === 'hi'
                      ? `${validity.daysLeft} दिन बाकी`
                      : `${validity.daysLeft}d left`}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          extendShopFreePlanAdmin(shop, 90, 'Free Plan (+90d)')
                            .then((dt) => {
                              showToast(
                                lang === 'hi'
                                  ? `${shop.shopName} को ${formatDateIN(dt, 'hi')} तक फ्री बढ़ा दिया गया।`
                                  : `${shop.shopName} extended free until ${formatDateIN(dt, 'en')}.`,
                                'success'
                              );
                              return onReload();
                            })
                            .catch((err) =>
                              showToast(err instanceof Error ? err.message : 'Extend failed.', 'error')
                            )
                        }
                        className="btn-3d-fresh px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {lang === 'hi' ? '+90 दिन फ्री' : '+90d Free'}
                      </button>
                    )}
                    {shop.whatsapp && (
                      <a
                        href={buildWhatsAppLink(
                          shop.whatsapp,
                          buildRenewalReminderMessage({
                            shopName: shop.shopName,
                            ownerName: shop.ownerName,
                            validUntil: validity.validUntil,
                            isExpired: validity.isExpired,
                            daysLeft: validity.daysLeft,
                          })
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                          validity.isExpired || validity.isExpiringSoon ? 'btn-3d-amber' : 'btn-3d-soft'
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'रिमाइंडर भेजें' : 'Send Reminder'}</span>
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 4. Subscription Plans Manager */}
      <SubscriptionPlansTab plans={plans} settings={settings} canEdit={canEdit} onReload={onReload} />
    </div>
  );
}
