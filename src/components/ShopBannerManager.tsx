import React, { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import {
  deleteBannerAdmin,
  saveShopkeeperBanner,
} from '../lib/firestoreService';
import { generateDocId } from '../lib/geo';
import { uploadCompressedImage } from '../lib/imageCompression';
import { formatFirestoreSaveError } from '../lib/validation';
import type { Banner, Shop } from '../lib/types';
import { SmartImage } from './SmartImage';

interface Props {
  shop: Shop;
  ownerUid: string;
  emailVerified: boolean;
  banners: Banner[];
  onChanged: () => Promise<void>;
}

export function ShopBannerManager({
  shop,
  ownerUid,
  emailVerified,
  banners,
  onChanged,
}: Props) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [title, setTitle] = useState('');
  const [titleHindi, setTitleHindi] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return;
    }
    const obj = URL.createObjectURL(imageFile);
    setPreviewUrl(obj);
    return () => {
      URL.revokeObjectURL(obj);
    };
  }, [imageFile]);

  const isShopApproved = shop.approvalStatus === 'approved';
  const isShopBlocked = shop.approvalStatus === 'blocked';

  const resetForm = () => {
    setEditingBanner(null);
    setTitle('');
    setTitleHindi('');
    setSubtitle('');
    setImageUrl('');
    setImageFile(null);
    setIsActive(true);
  };

  const startEdit = (b: Banner) => {
    setEditingBanner(b);
    setTitle(b.title || '');
    setTitleHindi(b.titleHindi || '');
    setSubtitle(b.subtitle || '');
    setImageUrl(b.imageUrl || '');
    setImageFile(null);
    setIsActive(Boolean(b.isActive));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailVerified) {
      showToast(
        lang === 'hi'
          ? 'बैनर अपलोड करने से पहले अपना ईमेल सत्यापित करें।'
          : 'Please verify your email before uploading a banner.',
        'error'
      );
      return;
    }
    if (isShopBlocked) {
      showToast(
        lang === 'hi'
          ? 'यह दुकान ब्लॉक की गई है, इसलिए बैनर अपलोड नहीं हो सकता।'
          : 'Blocked shops cannot upload banners.',
        'error'
      );
      return;
    }
    if (title.trim().length < 2) {
      showToast(
        lang === 'hi'
          ? 'कृपया बैनर शीर्षक दर्ज करें (कम से कम 2 अक्षर)।'
          : 'Please enter a banner title (at least 2 characters).',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      let finalImg = imageUrl.trim();
      if (imageFile) {
        finalImg = await uploadCompressedImage(imageFile, 'banner', 1080);
      }
      if (!finalImg) {
        showToast(
          lang === 'hi'
            ? 'कृपया बैनर फोटो चुनें (JPG, PNG, WebP)।'
            : 'Please select a banner image (JPG, PNG, WebP).',
          'error'
        );
        return;
      }

      const approvalStatus: 'approved' | 'pending' = editingBanner
        ? !editingBanner.approvalStatus || editingBanner.approvalStatus === 'approved'
          ? 'approved'
          : 'pending'
        : isShopApproved
        ? 'approved'
        : 'pending';

      await saveShopkeeperBanner(
        {
          bannerId: editingBanner ? editingBanner.bannerId : generateDocId('sban'),
          title: title.trim(),
          titleHindi: titleHindi.trim(),
          subtitle: subtitle.trim(),
          imageUrl: finalImg,
          targetUrl: `/shop/${shop.slug}`,
          ownerUid,
          shopId: shop.shopId,
          shopName: shop.shopName,
          approvalStatus,
          isActive: approvalStatus === 'approved' ? isActive : false,
          displayOrder: editingBanner ? editingBanner.displayOrder : banners.length + 10,
        },
        !editingBanner
      );

      showToast(
        editingBanner
          ? lang === 'hi'
            ? 'बैनर अपडेट हो गया।'
            : 'Banner updated.'
          : isShopApproved
          ? lang === 'hi'
            ? 'बैनर अपलोड हो गया और होम पेज व दुकान पेज पर दिख रहा है!'
            : 'Banner uploaded and now live on the Home Page and your Shop Profile!'
          : lang === 'hi'
          ? 'बैनर सेव हो गया! दुकान अप्रूव होते ही या एडमिन स्वीकृति पर यह दिखने लगेगा।'
          : 'Banner saved! It will appear publicly once approved by admin.',
        'success'
      );
      resetForm();
      await onChanged();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Banner upload failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (b: Banner) => {
    if (b.approvalStatus && b.approvalStatus !== 'approved') {
      showToast(
        lang === 'hi'
          ? 'एडमिन स्वीकृति के बाद ही इसे लाइव किया जा सकता है।'
          : 'This banner can go live once approved by admin.',
        'info'
      );
      return;
    }
    try {
      await saveShopkeeperBanner(
        {
          bannerId: b.bannerId,
          title: b.title,
          titleHindi: b.titleHindi || '',
          subtitle: b.subtitle || '',
          imageUrl: b.imageUrl,
          targetUrl: b.targetUrl,
          ownerUid,
          shopId: shop.shopId,
          shopName: shop.shopName,
          approvalStatus: 'approved',
          isActive: !b.isActive,
          displayOrder: b.displayOrder,
        },
        false
      );
      showToast(
        !b.isActive
          ? lang === 'hi'
            ? 'बैनर लाइव कर दिया गया।'
            : 'Banner is now visible.'
          : lang === 'hi'
          ? 'बैनर छुपाया गया।'
          : 'Banner hidden.',
        'success'
      );
      await onChanged();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Update failed.'), 'error');
    }
  };

  const handleDelete = async (bannerId: string) => {
    try {
      await deleteBannerAdmin(bannerId);
      setConfirmDeleteId(null);
      if (editingBanner?.bannerId === bannerId) resetForm();
      showToast(lang === 'hi' ? 'बैनर हटाया गया।' : 'Banner deleted.', 'success');
      await onChanged();
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Delete failed.'), 'error');
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-xl text-[#142019] flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-[#14532D]" />
            <span>
              {lang === 'hi' ? 'मेरा ऑफर बैनर / विज्ञापन' : 'Shop Promotional Banners'} ({banners.length})
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5B51] mt-0.5">
            {isShopApproved
              ? lang === 'hi'
                ? 'यहाँ से अपलोड किया गया बैनर होम पेज और आपकी दुकान के पेज पर सीधे दिखाई देगा।'
                : 'Banners uploaded here appear on the Home Page and your public Shop Profile.'
              : lang === 'hi'
              ? 'आपका बैनर सुरक्षित सेव होगा और एडमिन स्वीकृति के बाद सभी ग्राहकों को दिखेगा।'
              : 'Banners are saved here and go live once your shop or banner is approved by admin.'}
          </p>
        </div>
      </div>

      {/* Upload / Edit Form */}
      {!isShopBlocked && (
        <form
          onSubmit={handleSubmit}
          className={`surface-3d rounded-3xl p-5 space-y-4 ${
            editingBanner ? 'ring-2 ring-[#16A34A]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm sm:text-base text-[#142019]">
              {editingBanner
                ? lang === 'hi'
                  ? 'बैनर संपादित करें'
                  : 'Edit Banner'
                : lang === 'hi'
                ? 'नया ऑफर बैनर अपलोड करें'
                : 'Upload New Offer Banner'}
            </span>
            {editingBanner && (
              <button
                type="button"
                onClick={resetForm}
                className="btn-3d-soft inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'hi' ? 'बैनर शीर्षक (अंग्रेज़ी) *' : 'Banner Title (English) *'}
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
            <input
              maxLength={120}
              value={titleHindi}
              onChange={(e) => setTitleHindi(e.target.value)}
              placeholder={lang === 'hi' ? 'बैनर शीर्षक (हिंदी)' : 'Banner Title (Hindi)'}
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
            <input
              maxLength={200}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={lang === 'hi' ? 'ऑफर / विवरण (वैकल्पिक)' : 'Offer / Subtitle (optional)'}
              className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <label className="md:col-span-8 flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 border-dashed border-[#16A34A]/50 bg-[#F5F7F5] text-xs sm:text-sm font-semibold text-[#14532D] cursor-pointer hover:bg-white transition-colors min-h-[54px]">
              <Upload className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {imageFile
                  ? imageFile.name
                  : lang === 'hi'
                  ? 'बैनर फोटो चुनें (JPG, PNG, WebP)'
                  : 'Select Banner Photo (JPG, PNG, WebP)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>

            <div className="md:col-span-4 aspect-[16/7] rounded-xl overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] flex items-center justify-center">
              {previewUrl ? (
                <img src={previewUrl} alt="Banner preview" className="w-full h-full object-cover" />
              ) : imageUrl ? (
                <SmartImage src={imageUrl} alt="Banner preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[11px] font-medium text-[#4B5B51]">
                  {lang === 'hi' ? 'बैनर प्रीव्यू' : 'Banner Preview'}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#142019] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-[#14532D]"
                disabled={!isShopApproved && !editingBanner}
              />
              <span>
                {lang === 'hi' ? 'ग्राहकों को बैनर दिखाएं (Live)' : 'Show banner publicly (Live)'}
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="btn-3d-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4 text-[#FACC15]" />
              <span>
                {saving
                  ? lang === 'hi'
                    ? 'अपलोड हो रहा है...'
                    : 'Uploading...'
                  : editingBanner
                  ? lang === 'hi'
                    ? 'बैनर अपडेट करें'
                    : 'Update Banner'
                  : lang === 'hi'
                  ? 'बैनर अपलोड करें'
                  : 'Upload Banner'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Uploaded Banners Showcase */}
      {banners.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((b) => {
            const isApproved = !b.approvalStatus || b.approvalStatus === 'approved';
            const badgeText =
              b.approvalStatus === 'rejected'
                ? lang === 'hi'
                  ? 'अस्वीकृत'
                  : 'Rejected'
                : !isApproved
                ? lang === 'hi'
                  ? 'स्वीकृति लंबित'
                  : 'Pending Approval'
                : b.isActive
                ? lang === 'hi'
                  ? 'लाइव'
                  : 'Live'
                : lang === 'hi'
                ? 'छुपाया गया'
                : 'Hidden';
            const badgeTone =
              b.approvalStatus === 'rejected'
                ? 'bg-red-100 text-red-800'
                : !isApproved
                ? 'bg-amber-100 text-amber-800'
                : b.isActive
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-stone-200 text-stone-700';

            return (
              <div key={b.bannerId} className="surface-3d rounded-2xl overflow-hidden flex flex-col">
                <div className="relative aspect-[16/7] bg-[#14532D]">
                  <SmartImage
                    src={b.imageUrl}
                    alt={lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent p-4 flex flex-col justify-end text-white">
                    <span className={`self-start mb-1.5 px-2 py-0.5 rounded-lg text-[10px] font-bold ${badgeTone}`}>
                      {badgeText}
                    </span>
                    <div className="font-display font-bold text-base leading-tight truncate">
                      {lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                    </div>
                    {b.subtitle && <div className="text-xs text-white/85 truncate">{b.subtitle}</div>}
                  </div>
                </div>
                <div className="p-3 flex items-center justify-between gap-2 bg-white">
                  <span className="text-[11px] font-medium text-[#4B5B51] truncate">
                    → {b.targetUrl}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(b)}
                      aria-label="Edit banner"
                      className="btn-3d-soft p-2 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(b)}
                      aria-label="Toggle banner visibility"
                      className={`p-2 rounded-lg cursor-pointer ${
                        b.isActive ? 'btn-3d-amber' : 'btn-3d-fresh'
                      }`}
                    >
                      {b.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    {confirmDeleteId === b.bannerId ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(b.bannerId)}
                          className="btn-3d-danger px-2 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{lang === 'hi' ? 'हटाएं' : 'Yes'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="btn-3d-soft px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          {lang === 'hi' ? 'नहीं' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(b.bannerId)}
                        aria-label="Delete banner"
                        className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
