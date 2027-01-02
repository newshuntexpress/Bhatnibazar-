import React, { useEffect, useRef, useState } from 'react';
import { Edit3, Eye, EyeOff, Megaphone, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteAdCategoryAdmin,
  saveAdCategoryAdmin,
  seedDefaultAdCategoriesAdmin,
} from '../../lib/firestoreService';
import { getNextDisplayOrder } from '../../lib/categories';
import { formatFirestoreSaveError, formatINR } from '../../lib/validation';
import type { AdCategory } from '../../lib/types';

export function AdCategoriesTab({
  adCategories,
  canEdit,
  onReload,
}: {
  adCategories: AdCategory[];
  canEdit: boolean;
  onReload: () => Promise<void>;
}) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const formRef = useRef<HTMLFormElement | null>(null);
  const nameEnRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [acId, setAcId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [desc, setDesc] = useState('');
  const [pricePerDay, setPricePerDay] = useState('149');
  const [displayOrder, setDisplayOrder] = useState(() => String(getNextDisplayOrder(adCategories)));
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (editingId) return;
    setDisplayOrder(String(getNextDisplayOrder(adCategories)));
  }, [adCategories, editingId]);

  const resetForm = () => {
    setEditingId(null);
    setAcId('');
    setNameEn('');
    setNameHi('');
    setDesc('');
    setPricePerDay('149');
    setDisplayOrder(String(getNextDisplayOrder(adCategories)));
    setIsActive(true);
  };

  const startEdit = (ac: AdCategory) => {
    setEditingId(ac.adCategoryId);
    setAcId(ac.adCategoryId);
    setNameEn(ac.nameEnglish);
    setNameHi(ac.nameHindi);
    setDesc(ac.description);
    setPricePerDay(String(ac.pricePerDay));
    setDisplayOrder(String(ac.displayOrder));
    setIsActive(ac.isActive);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameEnRef.current?.focus({ preventScroll: true });
    }, 40);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDefaultAdCategoriesAdmin();
      showToast(
        lang === 'hi'
          ? '6 डिफ़ॉल्ट विज्ञापन श्रेणियाँ जोड़ दी गईं।'
          : '6 default ad categories saved.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = editingId
      ? editingId
      : acId.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
    if (cleanId.length < 2) {
      showToast(lang === 'hi' ? 'सही ID दर्ज करें (कम से कम 2 अक्षर)।' : 'Enter a valid Ad Category ID.', 'error');
      return;
    }
    const cleanEn = nameEn.trim();
    const cleanHi = nameHi.trim();
    if (cleanEn.length < 2 || cleanEn.length > 60) {
      showToast(
        lang === 'hi' ? 'अंग्रेज़ी नाम 2 से 60 अक्षरों का होना चाहिए।' : 'English name must be 2–60 characters.',
        'error'
      );
      return;
    }
    if (cleanHi.length < 1 || cleanHi.length > 60) {
      showToast(
        lang === 'hi' ? 'हिंदी नाम 1 से 60 अक्षरों का होना चाहिए।' : 'Hindi name must be 1–60 characters.',
        'error'
      );
      return;
    }
    const price = Number(pricePerDay);
    if (!Number.isFinite(price) || price < 0 || price > 1000000) {
      showToast(
        lang === 'hi' ? 'कीमत ₹0 से ₹10,00,000 के बीच रखें।' : 'Daily price must be between ₹0 and ₹10,00,000.',
        'error'
      );
      return;
    }
    const parsedOrder =
      displayOrder.trim() === ''
        ? editingId
          ? 1
          : getNextDisplayOrder(adCategories)
        : Number(displayOrder);
    if (!Number.isFinite(parsedOrder) || parsedOrder < 0 || parsedOrder > 999) {
      showToast(
        lang === 'hi' ? 'Order नंबर 0 से 999 के बीच रखें।' : 'Display order must be between 0 and 999.',
        'error'
      );
      return;
    }
    setBusy(true);
    try {
      await saveAdCategoryAdmin(
        {
          adCategoryId: cleanId,
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          description: desc.trim().slice(0, 240),
          pricePerDay: price,
          isActive,
          displayOrder: Math.round(parsedOrder),
        },
        !editingId
      );
      showToast(
        editingId
          ? lang === 'hi'
            ? 'विज्ञापन श्रेणी अपडेट हो गई।'
            : 'Ad category updated.'
          : lang === 'hi'
          ? 'नई विज्ञापन श्रेणी जुड़ गई।'
          : 'Ad category created.',
        'success'
      );
      resetForm();
      await onReload();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Save failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (ac: AdCategory) => {
    try {
      await saveAdCategoryAdmin(
        {
          adCategoryId: ac.adCategoryId,
          nameEnglish: ac.nameEnglish,
          nameHindi: ac.nameHindi,
          description: ac.description,
          pricePerDay: ac.pricePerDay,
          isActive: !ac.isActive,
          displayOrder: ac.displayOrder,
        },
        false
      );
      showToast(
        !ac.isActive
          ? lang === 'hi'
            ? 'विज्ञापन श्रेणी सक्रिय हुई।'
            : 'Ad category activated.'
          : lang === 'hi'
          ? 'विज्ञापन श्रेणी छुपाई गई।'
          : 'Ad category hidden.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Update failed.'), 'error');
    }
  };

  const handleDelete = async (ac: AdCategory) => {
    try {
      await deleteAdCategoryAdmin(ac.adCategoryId);
      setConfirmDeleteId(null);
      showToast(lang === 'hi' ? 'विज्ञापन श्रेणी हटाई गई।' : 'Ad category deleted.', 'success');
      if (editingId === ac.adCategoryId) resetForm();
      await onReload();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Delete failed.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-[#142019] flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#14532D]" />
            <span>{lang === 'hi' ? 'विज्ञापन श्रेणियाँ (Ad Categories)' : 'Ad Categories'}</span>
          </h2>
          <p className="text-xs text-[#4B5B51] mt-0.5">
            {lang === 'hi'
              ? 'होम बैनर, फीचर्ड शॉप और त्योहार ऑफर जैसे विज्ञापन प्रकार और प्रतिदिन का शुल्क तय करें।'
              : 'Configure promotional ad types and daily rates for banners and featured shop placements.'}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="btn-3d-accent inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {seeding
                ? '...'
                : lang === 'hi'
                ? '6 डिफ़ॉल्ट Ad Categories जोड़ें'
                : 'Initialize Default Ad Categories'}
            </span>
          </button>
        )}
      </div>

      {canEdit && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`surface-3d rounded-3xl p-5 sm:p-6 space-y-4 transition-shadow ${
            editingId ? 'ring-2 ring-[#FACC15] shadow-lg' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#142019]">
              {editingId
                ? lang === 'hi'
                  ? 'विज्ञापन श्रेणी संपादित करें'
                  : 'Edit Ad Category'
                : lang === 'hi'
                ? 'नई विज्ञापन श्रेणी जोड़ें'
                : 'Create New Ad Category'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="btn-3d-soft px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <input
              required
              readOnly={Boolean(editingId)}
              maxLength={64}
              value={acId}
              onChange={(e) => setAcId(e.target.value)}
              placeholder="ID (e.g. hero-banner)"
              className={`h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm ${
                editingId ? 'bg-[#EEF3EF]' : 'bg-white'
              }`}
            />
            <input
              ref={nameEnRef}
              required
              maxLength={60}
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="English Name (e.g. Hero Banner Ad)"
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
            <input
              required
              maxLength={60}
              value={nameHi}
              onChange={(e) => setNameHi(e.target.value)}
              placeholder="हिंदी नाम (जैसे: होम बैनर)"
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
            <input
              maxLength={240}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={lang === 'hi' ? 'विवरण (वैकल्पिक)' : 'Short description'}
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
            <input
              required
              type="number"
              min="0"
              step="1"
              value={pricePerDay}
              onChange={(e) => setPricePerDay(e.target.value)}
              placeholder="Price / Day (₹)"
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm tabular-nums"
            />
            <input
              type="number"
              min="0"
              max="999"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              title={
                lang === 'hi'
                  ? 'नई श्रेणी के लिए अगला सीरियल नंबर अपने-आप भर जाता है (चाहें तो बदल सकते हैं)'
                  : 'Automatically fills the next serial number for new ad categories (editable)'
              }
              placeholder={lang === 'hi' ? 'S.No. (ऑटो)' : 'S.No. (Auto)'}
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#142019] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-[#14532D]"
              />
              <span>{lang === 'hi' ? 'सक्रिय रखें (Active)' : 'Active'}</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>
                {busy
                  ? '...'
                  : editingId
                  ? lang === 'hi'
                    ? 'अपडेट करें'
                    : 'Update Ad Category'
                  : lang === 'hi'
                  ? 'Ad Category जोड़ें'
                  : 'Save Ad Category'}
              </span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {adCategories.map((ac) => (
          <div key={ac.adCategoryId} className="surface-3d rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display font-bold text-base text-[#142019] truncate">
                    {lang === 'hi' ? ac.nameHindi : ac.nameEnglish}
                  </div>
                  <div className="text-xs text-[#4B5B51] truncate">
                    {lang === 'hi' ? ac.nameEnglish : ac.nameHindi}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#14532D] text-[#FACC15] text-xs font-bold tabular-nums shrink-0">
                  {formatINR(ac.pricePerDay)}/{lang === 'hi' ? 'दिन' : 'day'}
                </span>
              </div>
              {ac.description && (
                <p className="text-xs text-[#4B5B51] leading-relaxed">{ac.description}</p>
              )}
              <div className="text-[11px] font-semibold flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[#4B5B51]">ID: {ac.adCategoryId}</span>
                <span>·</span>
                <span className="text-[#4B5B51]">S.No. {ac.displayOrder}</span>
                <span>·</span>
                <span className={ac.isActive ? 'text-[#15803D]' : 'text-red-700'}>
                  {ac.isActive ? (lang === 'hi' ? 'सक्रिय' : 'Active') : lang === 'hi' ? 'बंद' : 'Hidden'}
                </span>
              </div>
            </div>

            {canEdit && (
              <div className="flex items-center gap-2 pt-3 border-t border-[#DCE5DE]">
                <button
                  type="button"
                  onClick={() => startEdit(ac)}
                  className="btn-3d-soft flex-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'संपादित करें' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  title={ac.isActive ? 'Hide' : 'Show'}
                  onClick={() => toggleActive(ac)}
                  className={`p-2 rounded-lg cursor-pointer ${ac.isActive ? 'btn-3d-amber' : 'btn-3d-fresh'}`}
                >
                  {ac.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                {confirmDeleteId === ac.adCategoryId ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(ac)}
                      className="btn-3d-danger px-2.5 py-2 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'hi' ? 'हटाएं' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="btn-3d-soft px-2 py-2 rounded-lg text-[11px] font-semibold cursor-pointer"
                    >
                      {lang === 'hi' ? 'नहीं' : 'No'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => setConfirmDeleteId(ac.adCategoryId)}
                    className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {adCategories.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 surface-3d rounded-3xl p-10 text-center text-sm text-[#4B5B51]">
            {lang === 'hi'
              ? 'अभी कोई विज्ञापन श्रेणी नहीं बनी है। ऊपर "6 डिफ़ॉल्ट Ad Categories जोड़ें" दबाएं या नई बनाएं।'
              : 'No ad categories configured yet. Click "Initialize Default Ad Categories" above or create one.'}
          </div>
        )}
      </div>
    </div>
  );
}
