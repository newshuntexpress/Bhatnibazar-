import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteSubscriptionPlanAdmin,
  savePaymentSettingsAdmin,
  saveSubscriptionPlanAdmin,
  seedDefaultSubscriptionPlansAdmin,
} from '../../lib/firestoreService';
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  type PaymentSettings,
  type SubscriptionPlan,
} from '../../lib/subscription';

interface Props {
  plans: SubscriptionPlan[];
  settings?: PaymentSettings;
  canEdit: boolean;
  onReload: () => Promise<void>;
}

export function SubscriptionPlansTab({ plans, settings, canEdit, onReload }: Props) {
  const { lang } = useLanguage();
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement | null>(null);
  const currentSettings = settings || DEFAULT_PAYMENT_SETTINGS;
  const isFreeMode = Boolean(currentSettings.freePlanEnabled);

  const persistedIds = useMemo(() => new Set(plans.map((p) => p.planId)), [plans]);
  const isUsingDefaults = plans.length === 0;
  const visiblePlans = isUsingDefaults ? DEFAULT_SUBSCRIPTION_PLANS : plans;
  const [togglingMode, setTogglingMode] = useState(false);
  const [convertingAll, setConvertingAll] = useState(false);

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [pId, setPId] = useState('');
  const [pEn, setPEn] = useState('');
  const [pHi, setPHi] = useState('');
  const [pDays, setPDays] = useState('90');
  const [pPrice, setPPrice] = useState('299');
  const [pDesc, setPDesc] = useState('');
  const [pOrder, setPOrder] = useState(String(visiblePlans.length + 1));
  const [pActive, setPActive] = useState(true);
  const [savingPlan, setSavingPlan] = useState(false);
  const [seedingPlans, setSeedingPlans] = useState(false);
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingPlanId(null);
    setPId('');
    setPEn('');
    setPHi('');
    setPDays('90');
    setPPrice('299');
    setPDesc('');
    setPOrder(String(visiblePlans.length + 1));
    setPActive(true);
  };

  const startEditPlan = (p: SubscriptionPlan) => {
    setEditingPlanId(p.planId);
    setPId(p.planId);
    setPEn(p.nameEnglish);
    setPHi(p.nameHindi);
    setPDays(String(p.durationDays));
    setPPrice(String(p.priceInr));
    setPDesc(p.description);
    setPOrder(String(p.displayOrder));
    setPActive(p.isActive);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const rawId = editingPlanId || pId || pEn;
    const cleanId = rawId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64);

    if (cleanId.length < 2) {
      showToast(lang === 'hi' ? 'कृपया सही Plan ID दर्ज करें।' : 'Enter a valid Plan ID (min 2 chars).', 'error');
      return;
    }
    if (pEn.trim().length < 2) {
      showToast(lang === 'hi' ? 'कृपया अंग्रेज़ी नाम दर्ज करें।' : 'English name must be at least 2 characters.', 'error');
      return;
    }
    if (pHi.trim().length < 1) {
      showToast(lang === 'hi' ? 'कृपया हिंदी नाम दर्ज करें।' : 'Please enter a Hindi name.', 'error');
      return;
    }
    const days = Number(pDays);
    const price = Number(pPrice);
    const order = Number(pOrder);
    if (!Number.isFinite(days) || days < 1 || days > 3650) {
      showToast(lang === 'hi' ? 'वैलिडिटी 1 से 3650 दिन के बीच रखें।' : 'Validity must be 1–3650 days.', 'error');
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 100000) {
      showToast(lang === 'hi' ? 'कीमत ₹0 (फ्री) से ₹1,00,000 के बीच रखें।' : 'Price must be ₹0 (Free) to ₹1,00,000.', 'error');
      return;
    }

    const isNewDoc = !persistedIds.has(cleanId);

    setSavingPlan(true);
    try {
      await saveSubscriptionPlanAdmin(
        {
          planId: cleanId,
          nameEnglish: pEn.trim().slice(0, 60),
          nameHindi: pHi.trim().slice(0, 60),
          durationDays: Math.round(days),
          priceInr: Math.round(price),
          description: pDesc.trim().slice(0, 240),
          isActive: pActive,
          displayOrder: Number.isFinite(order) && order >= 0 ? Math.min(999, Math.round(order)) : 1,
        },
        isNewDoc
      );
      showToast(
        isNewDoc
          ? lang === 'hi'
            ? 'रिन्यूअल प्लान सेव हो गया।'
            : 'Renewal plan saved.'
          : lang === 'hi'
          ? 'रिन्यूअल प्लान अपडेट हो गया।'
          : 'Renewal plan updated.',
        'success'
      );
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleToggleActive = async (p: SubscriptionPlan) => {
    if (!canEdit) return;
    const isNewDoc = !persistedIds.has(p.planId);
    try {
      await saveSubscriptionPlanAdmin(
        {
          planId: p.planId,
          nameEnglish: p.nameEnglish,
          nameHindi: p.nameHindi,
          durationDays: p.durationDays,
          priceInr: p.priceInr,
          description: p.description,
          isActive: !p.isActive,
          displayOrder: p.displayOrder,
        },
        isNewDoc
      );
      showToast(
        !p.isActive
          ? lang === 'hi'
            ? 'प्लान सक्रिय किया गया।'
            : 'Plan enabled.'
          : lang === 'hi'
          ? 'प्लान छुपाया गया।'
          : 'Plan hidden.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleSeedPlans = async () => {
    if (!canEdit) return;
    setSeedingPlans(true);
    try {
      const added = await seedDefaultSubscriptionPlansAdmin();
      showToast(
        added > 0
          ? lang === 'hi'
            ? `${added} डिफ़ॉल्ट रिन्यूअल प्लान डेटाबेस में सेव हो गए।`
            : `${added} default renewal plan${added === 1 ? '' : 's'} saved to Firestore.`
          : lang === 'hi'
          ? 'सभी 3 डिफ़ॉल्ट प्लान पहले से मौजूद हैं।'
          : 'All 3 default plans already exist (existing plans preserved).',
        added > 0 ? 'success' : 'info'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seeding failed.', 'error');
    } finally {
      setSeedingPlans(false);
    }
  };

  const handleToggleFreePlanMode = async (enableFree: boolean) => {
    if (!canEdit) return;
    setTogglingMode(true);
    try {
      await savePaymentSettingsAdmin({
        settingId: 'payment',
        upiId: currentSettings.upiId || '',
        merchantName: currentSettings.merchantName || 'Bhatni Bazar',
        adminWhatsapp: currentSettings.adminWhatsapp || '',
        trialDays: currentSettings.trialDays || 90,
        freePlanEnabled: enableFree,
        freePlanLabel: enableFree ? 'Free Plan — Continue Free' : currentSettings.freePlanLabel || '',
      });
      showToast(
        enableFree
          ? lang === 'hi'
            ? 'फ्री प्लान चालू हो गया! सभी दुकानदार बिना भुगतान के जारी रख सकते हैं।'
            : 'Free Plan enabled! All shopkeepers can continue free with no payment required.'
          : lang === 'hi'
          ? 'पेड रिन्यूअल मोड चालू हो गया (GPay / PhonePe / QR)।'
          : 'Paid Renewal mode enabled (GPay / PhonePe / QR).',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mode update failed.', 'error');
    } finally {
      setTogglingMode(false);
    }
  };

  const handleMakeSinglePlanFree = async (p: SubscriptionPlan) => {
    if (!canEdit) return;
    const isNewDoc = !persistedIds.has(p.planId);
    try {
      await saveSubscriptionPlanAdmin(
        {
          planId: p.planId,
          nameEnglish: p.nameEnglish,
          nameHindi: p.nameHindi,
          durationDays: p.durationDays,
          priceInr: 0,
          description: p.description,
          isActive: true,
          displayOrder: p.displayOrder,
        },
        isNewDoc
      );
      showToast(
        lang === 'hi'
          ? `"${p.nameHindi}" अब फ्री प्लान (₹0) है।`
          : `"${p.nameEnglish}" is now a Free Plan (₹0).`,
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleConvertAllPlansFree = async () => {
    if (!canEdit) return;
    setConvertingAll(true);
    try {
      for (const p of visiblePlans) {
        await saveSubscriptionPlanAdmin(
          {
            planId: p.planId,
            nameEnglish: p.nameEnglish,
            nameHindi: p.nameHindi,
            durationDays: p.durationDays,
            priceInr: 0,
            description: p.description,
            isActive: true,
            displayOrder: p.displayOrder,
          },
          !persistedIds.has(p.planId)
        );
      }
      showToast(
        lang === 'hi'
          ? 'सभी रिन्यूअल प्लान फ्री (₹0) में बदल दिए गए।'
          : 'All renewal plans converted to Free (₹0).',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Conversion failed.', 'error');
    } finally {
      setConvertingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Global Continue Free Plan Toggle Card */}
      <div
        className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm ${
          isFreeMode
            ? 'bg-[#ECFDF3] border-[#16A34A] text-[#14532D]'
            : 'bg-white border-[#DCE5DE] text-[#142019]'
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg sm:text-xl">
              {isFreeMode
                ? lang === 'hi'
                  ? 'फ्री प्लान चालू है (Continue Free Plan Active)'
                  : 'Free Plan Mode Active (Continue Free)'
                : lang === 'hi'
                ? 'पेड रिन्यूअल मोड चालू है'
                : 'Paid Renewal Mode Active'}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                isFreeMode ? 'bg-[#16A34A] text-white' : 'bg-[#FEF9C3] text-[#14532D]'
              }`}
            >
              {isFreeMode ? '₹0 FREE' : 'PAID'}
            </span>
          </div>
          <p className="text-xs sm:text-sm opacity-90 max-w-2xl">
            {isFreeMode
              ? lang === 'hi'
                ? 'अभी सभी दुकानदार बिना किसी भुगतान के अपनी दुकान फ्री चला सकते हैं — डैशबोर्ड पर पेमेंट बॉक्स नहीं दिखेगा।'
                : 'All shopkeepers continue free with no payment required — the payment wall is hidden on their dashboards.'
              : lang === 'hi'
              ? 'चाहें तो एक क्लिक में पूरे ऐप को "Continue Free Plan" पर सेट करें ताकि सभी दुकानदार फ्री जारी रख सकें।'
              : 'Switch on "Continue Free Plan" anytime to keep all shops free with zero payment required.'}
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={togglingMode}
              onClick={() => handleToggleFreePlanMode(!isFreeMode)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                isFreeMode ? 'btn-3d-amber' : 'btn-3d-fresh'
              }`}
            >
              {togglingMode
                ? lang === 'hi'
                  ? 'अपडेट हो रहा है...'
                  : 'Updating...'
                : isFreeMode
                ? lang === 'hi'
                  ? 'पेड मोड पर वापस जाएं'
                  : 'Switch to Paid Mode'
                : lang === 'hi'
                ? 'Continue Free Plan चालू करें'
                : 'Continue Free Plan (₹0)'}
            </button>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-[#142019]">
            {lang === 'hi' ? 'रिन्यूअल सब्सक्रिप्शन प्लान' : 'Renewal Subscription Plans'}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5B51] mt-0.5">
            {lang === 'hi'
              ? 'यहाँ से पैक को फ्री (₹0) करें, कीमत/वैलिडिटी (दिन), हिंदी/अंग्रेज़ी नाम और सक्रिय स्थिति एडिट करें।'
              : 'Convert plans to Free (₹0), edit price, validity days, Hindi/English names, order, or visibility.'}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={convertingAll}
              onClick={handleConvertAllPlansFree}
              className="btn-3d-fresh inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <span>
                {convertingAll
                  ? lang === 'hi'
                    ? 'बदल रहा है...'
                    : 'Converting...'
                  : lang === 'hi'
                  ? 'सभी प्लान फ्री (₹0) करें'
                  : 'Make All Plans Free (₹0)'}
              </span>
            </button>
            <button
              type="button"
              disabled={seedingPlans}
              onClick={handleSeedPlans}
              className="btn-3d-accent inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <Layers className="w-4 h-4" />
              <span>
                {seedingPlans
                  ? lang === 'hi'
                    ? 'सेव हो रहा है...'
                    : 'Saving...'
                  : lang === 'hi'
                  ? '3 डिफ़ॉल्ट प्लान लोड करें'
                  : 'Init 3 Default Plans'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Form */}
      {canEdit ? (
        <form
          ref={formRef}
          onSubmit={handleSavePlan}
          className={`surface-3d rounded-3xl p-5 sm:p-6 space-y-4 transition-all ${
            editingPlanId ? 'ring-2 ring-[#16A34A] bg-[#ECFDF3]/40' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#142019]">
              {editingPlanId
                ? lang === 'hi'
                  ? `प्लान एडिट कर रहे हैं: ${pEn || editingPlanId}`
                  : `Editing Plan: ${pEn || editingPlanId}`
                : lang === 'hi'
                ? 'नया रिन्यूअल प्लान जोड़ें'
                : 'Add New Renewal Plan'}
            </h3>
            {editingPlanId && (
              <button
                type="button"
                onClick={resetForm}
                className="btn-3d-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'रद्द करें' : 'Cancel Edit'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LabeledField label={lang === 'hi' ? 'Plan ID *' : 'Plan ID *'}>
              <input
                required
                disabled={Boolean(editingPlanId)}
                value={pId}
                onChange={(e) => setPId(e.target.value)}
                placeholder="e.g. plan-3-months"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm bg-white disabled:bg-[#EEF3EF] font-mono"
              />
            </LabeledField>

            <LabeledField label={lang === 'hi' ? 'अंग्रेज़ी नाम *' : 'English Name *'}>
              <input
                required
                maxLength={60}
                value={pEn}
                onChange={(e) => setPEn(e.target.value)}
                placeholder="3 Months Pack"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm bg-white"
              />
            </LabeledField>

            <LabeledField label={lang === 'hi' ? 'हिंदी नाम *' : 'Hindi Name *'}>
              <input
                required
                maxLength={60}
                value={pHi}
                onChange={(e) => setPHi(e.target.value)}
                placeholder="3 महीने पैक"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm bg-white"
              />
            </LabeledField>

            <LabeledField label={lang === 'hi' ? 'कीमत (₹, 0 = फ्री) *' : 'Price (₹, 0 = Free) *'}>
              <input
                required
                type="number"
                min={0}
                max={100000}
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                placeholder="0 for Free"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm tabular-nums bg-white"
              />
            </LabeledField>

            <LabeledField label={lang === 'hi' ? 'वैलिडिटी (दिन) *' : 'Validity (Days) *'}>
              <input
                required
                type="number"
                min={1}
                max={3650}
                value={pDays}
                onChange={(e) => setPDays(e.target.value)}
                placeholder="90"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm tabular-nums bg-white"
              />
            </LabeledField>

            <LabeledField label={lang === 'hi' ? 'क्रम (Order)' : 'Display Order'}>
              <input
                type="number"
                min={0}
                max={999}
                value={pOrder}
                onChange={(e) => setPOrder(e.target.value)}
                placeholder="1"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm tabular-nums bg-white"
              />
            </LabeledField>

            <div className="sm:col-span-2">
              <LabeledField label={lang === 'hi' ? 'विवरण (Short Description)' : 'Short Description'}>
                <input
                  maxLength={240}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  placeholder="Full shop listing, products, WhatsApp & map calls..."
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm bg-white"
                />
              </LabeledField>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#142019] cursor-pointer">
              <input
                type="checkbox"
                checked={pActive}
                onChange={(e) => setPActive(e.target.checked)}
                className="w-4 h-4 accent-[#14532D]"
              />
              <span>
                {lang === 'hi' ? 'दुकानदार को दिखाएं (Active)' : 'Show to shopkeepers (Active)'}
              </span>
            </label>

            <button
              type="submit"
              disabled={savingPlan}
              className="btn-3d-primary inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {editingPlanId ? <Save className="w-4 h-4 text-[#FACC15]" /> : <Plus className="w-4 h-4 text-[#FACC15]" />}
              <span>
                {savingPlan
                  ? lang === 'hi'
                    ? 'सेव हो रहा है...'
                    : 'Saving...'
                  : editingPlanId
                  ? lang === 'hi'
                    ? 'बदलाव सेव करें'
                    : 'Save Plan Changes'
                  : lang === 'hi'
                  ? 'नया प्लान जोड़ें'
                  : 'Add Renewal Plan'}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {lang === 'hi'
            ? 'रिन्यूअल प्लान एडिट करने का अधिकार केवल Admin और Manager को है।'
            : 'Only Admins and Managers can edit renewal subscription plans.'}
        </div>
      )}

      {isUsingDefaults && (
        <div className="p-3.5 rounded-2xl bg-[#FEF9C3] border border-[#FACC15] text-xs sm:text-sm text-[#14532D] font-medium">
          {lang === 'hi'
            ? 'अभी नीचे डिफ़ॉल्ट प्लान दिख रहे हैं। किसी भी प्लान पर "Edit" दबाकर कीमत/दिन बदलकर सेव करें या "3 डिफ़ॉल्ट प्लान लोड करें" दबाएं।'
            : 'Showing built-in default plans below. Click Edit on any card to customize & save it, or click "Init 3 Default Plans".'}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visiblePlans.map((p) => {
          const isPersisted = persistedIds.has(p.planId);
          return (
            <div
              key={p.planId}
              className={`surface-3d rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                editingPlanId === p.planId ? 'ring-2 ring-[#16A34A]' : ''
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-[#142019] truncate">
                      {p.nameEnglish}
                    </h3>
                    <p className="text-xs font-medium text-[#4B5B51] truncate">{p.nameHindi}</p>
                  </div>
                  <span className={`font-display font-extrabold text-xl tabular-nums shrink-0 ${p.priceInr === 0 ? 'text-[#16A34A]' : 'text-[#14532D]'}`}>
                    {p.priceInr === 0 ? (lang === 'hi' ? 'फ्री (₹0)' : 'FREE') : `₹${p.priceInr}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#FEF9C3] text-[#14532D] tabular-nums">
                    {p.durationDays} {lang === 'hi' ? 'दिन' : 'days'}
                  </span>
                  {p.priceInr === 0 && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#16A34A] text-white">
                      {lang === 'hi' ? 'फ्री प्लान' : 'FREE PLAN'}
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-lg ${
                      p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {p.isActive ? (lang === 'hi' ? 'सक्रिय' : 'Active') : lang === 'hi' ? 'छुपाया गया' : 'Hidden'}
                  </span>
                  {!isPersisted && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-800">
                      {lang === 'hi' ? 'डिफ़ॉल्ट' : 'Default'}
                    </span>
                  )}
                  <span className="text-[#4B5B51] font-normal tabular-nums">#{p.displayOrder}</span>
                </div>

                {p.description && <p className="text-xs text-[#4B5B51] leading-relaxed">{p.description}</p>}
              </div>

              {canEdit && (
                <div className="space-y-2 pt-3 border-t border-[#DCE5DE]">
                  {p.priceInr > 0 && (
                    <button
                      type="button"
                      onClick={() => handleMakeSinglePlanFree(p)}
                      className="btn-3d-fresh w-full py-1.5 px-3 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {lang === 'hi' ? 'इसे फ्री प्लान (₹0) बनाएं' : 'Make Free Plan (₹0)'}
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditPlan(p)}
                    className="btn-3d-primary flex-1 py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>{lang === 'hi' ? 'एडिट करें' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    title={p.isActive ? 'Hide Plan' : 'Show Plan'}
                    aria-label={p.isActive ? 'Hide Plan' : 'Show Plan'}
                    className="btn-3d-soft p-2 rounded-xl cursor-pointer"
                  >
                    {p.isActive ? <EyeOff className="w-4 h-4 text-[#142019]" /> : <Eye className="w-4 h-4 text-[#16A34A]" />}
                  </button>
                  {isPersisted &&
                    (confirmDeletePlanId === p.planId ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            deleteSubscriptionPlanAdmin(p.planId)
                              .then(() => {
                                setConfirmDeletePlanId(null);
                                if (editingPlanId === p.planId) resetForm();
                                showToast(lang === 'hi' ? 'प्लान हटाया गया।' : 'Plan deleted.', 'success');
                                return onReload();
                              })
                              .catch((err) =>
                                showToast(err instanceof Error ? err.message : 'Delete failed.', 'error')
                              )
                          }
                          className="btn-3d-danger px-2.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{lang === 'hi' ? 'हटाएं' : 'Yes'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlanId(null)}
                          className="btn-3d-soft px-2 py-2 rounded-xl text-[11px] font-semibold cursor-pointer"
                        >
                          {lang === 'hi' ? 'नहीं' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePlanId(p.planId)}
                        className="btn-3d-danger p-2 rounded-xl cursor-pointer"
                        aria-label="Delete plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LabeledField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#142019] mb-1">{label}</span>
      {children}
    </label>
  );
}
