import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import {
  createProductRecord,
  fetchActiveCategories,
  fetchMyShops,
  fetchProductById,
  updateProductRecord,
} from '../lib/firestoreService';
import { generateDocId } from '../lib/geo';
import { deleteMediaIfOwned, uploadCompressedImage } from '../lib/imageCompression';
import { findProductImages, type AutoImageOption } from '../lib/productAutoImage';
import { clampStr, formatFirestoreSaveError } from '../lib/validation';
import type { Category, Shop } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { SmartImage } from '../components/SmartImage';
import { CategoryPicker } from '../components/CategoryPicker';

export function ProductFormPage() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const queryCategory = searchParams.get('category') || '';
  const isEdit = Boolean(productId);
  const { lang, t } = useLanguage();
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageMeta(isEdit ? 'Edit Product – Bhatni Bazar' : 'Add Product – Bhatni Bazar', 'Create or update a product listing for your shop.');

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shop, setShop] = useState<Shop | null>(null);
  const [productName, setProductName] = useState('');
  const [categoryId, setCategoryId] = useState('grocery');
  const [price, setPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('0');
  const [description, setDescription] = useState('');
  const [availability, setAvailability] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [autoOptions, setAutoOptions] = useState<AutoImageOption[]>([]);
  const [autoSearching, setAutoSearching] = useState(false);
  const [autoLocked, setAutoLocked] = useState(false);
  const [autoMatchedName, setAutoMatchedName] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return;
    }
    const obj = URL.createObjectURL(imageFile);
    setPreviewUrl(obj);
    return () => URL.revokeObjectURL(obj);
  }, [imageFile]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/login');
      return;
    }
    Promise.all([
      fetchActiveCategories(),
      fetchMyShops(user.uid),
      productId ? fetchProductById(productId) : Promise.resolve(null),
    ])
      .then(([cats, shops, existing]) => {
        setCategories(cats);
        setShop(shops[0] || null);
        if (existing) {
          if (existing.ownerUid !== user.uid) {
            showToast('You do not have permission to edit this product.', 'error');
            navigate('/dashboard');
            return;
          }
          setProductName(existing.productName || '');
          setCategoryId(existing.categoryId || shops[0]?.categoryId || 'grocery');
          setPrice(existing.price != null ? String(existing.price) : '');
          setDiscountedPrice(existing.discountedPrice != null ? String(existing.discountedPrice) : '0');
          setDescription(existing.description || '');
          setAvailability(existing.availability ?? true);
          setImageUrl(existing.imageUrl || '');
          if (existing.imageUrl) {
            setAutoLocked(true);
          }
        } else if (queryCategory && cats.some((c) => c.categoryId === queryCategory)) {
          setCategoryId(queryCategory);
        } else if (shops[0]) {
          setCategoryId(shops[0].categoryId || 'grocery');
        }
      })
      .catch((err) => {
        showToast(formatFirestoreSaveError(err, lang), 'error');
      })
      .finally(() => setLoading(false));
  }, [authReady, user, productId, queryCategory, navigate, showToast, lang]);

  // Automatically find and display a product photo as the shopkeeper types the product name
  useEffect(() => {
    const cleanName = productName.trim();
    if (loading || imageFile || autoLocked) return;
    if (cleanName.length < 2) {
      setAutoOptions([]);
      setAutoSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setAutoSearching(true);
      try {
        const hits = await findProductImages(cleanName, categoryId, controller.signal);
        if (controller.signal.aborted) return;
        setAutoOptions(hits);
        if (hits.length > 0) {
          setImageUrl(hits[0].url);
          setAutoMatchedName(cleanName);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAutoSearching(false);
        }
      }
    }, 500);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [productName, categoryId, loading, imageFile, autoLocked]);

  const handleRefreshAutoImage = async () => {
    const cleanName = productName.trim();
    if (cleanName.length < 2) {
      showToast(
        lang === 'hi'
          ? 'पहले उत्पाद का नाम लिखें।'
          : 'Please enter a product name first.',
        'info'
      );
      return;
    }
    setImageFile(null);
    setAutoLocked(false);
    setAutoSearching(true);
    try {
      const hits = await findProductImages(cleanName, categoryId);
      setAutoOptions(hits);
      if (hits.length > 0) {
        setImageUrl(hits[0].url);
        setAutoMatchedName(cleanName);
        showToast(
          lang === 'hi'
            ? 'उत्पाद के अनुसार फोटो मिल गई।'
            : 'Matched product photo loaded.',
          'success'
        );
      } else {
        showToast(
          lang === 'hi'
            ? 'ऑटो फोटो नहीं मिली। कृपया नीचे से अपनी फोटो अपलोड करें।'
            : 'No automatic photo found. Please upload your own photo below.',
          'info'
        );
      }
    } finally {
      setAutoSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !shop) return;
    if (!user.emailVerified) {
      showToast(
        lang === 'hi'
          ? 'उत्पाद सहेजने से पहले अपना ईमेल सत्यापित करें।'
          : 'Please verify your email before saving products.',
        'error'
      );
      return;
    }

    const cleanName = clampStr(productName, 120);
    if (cleanName.length < 2) {
      showToast(
        lang === 'hi'
          ? 'उत्पाद का नाम कम से कम 2 अक्षर का होना चाहिए।'
          : 'Product name must be at least 2 characters.',
        'error'
      );
      return;
    }

    const pNum = parseFloat(price);
    const dNum = parseFloat(discountedPrice || '0');
    if (!Number.isFinite(pNum) || pNum <= 0 || pNum > 10000000) {
      showToast('Please enter a valid price between 1 and 1,00,00,000.', 'error');
      return;
    }
    if (!Number.isFinite(dNum) || dNum < 0 || dNum > pNum) {
      showToast('Discounted price must be between 0 and regular price.', 'error');
      return;
    }

    setBusy(true);
    try {
      const targetId = productId || generateDocId('prod');
      const safeShopName = clampStr(shop.shopName || 'Shop', 100);
      const safeShopNameFinal = safeShopName.length >= 2 ? safeShopName : 'Shop';
      let finalUrl = (imageUrl || '').trim();
      if (imageFile) {
        const uploaded = await uploadCompressedImage(imageFile, 'product', 960);
        if (isEdit && imageUrl && imageUrl !== uploaded) {
          void deleteMediaIfOwned(imageUrl);
        }
        finalUrl = uploaded;
      }

      if (isEdit && productId) {
        await updateProductRecord(productId, {
          productName: cleanName,
          categoryId: categoryId || 'grocery',
          imageUrl: finalUrl,
          price: pNum,
          discountedPrice: dNum,
          description: clampStr(description, 800),
          availability: Boolean(availability),
          shopName: safeShopNameFinal,
          shopSlug: shop.slug,
        });
        showToast(lang === 'hi' ? 'उत्पाद अपडेट हो गया।' : 'Product updated.', 'success');
      } else {
        await createProductRecord({
          productId: targetId,
          shopId: shop.shopId,
          ownerUid: user.uid,
          shopName: safeShopNameFinal,
          shopSlug: shop.slug,
          shopApprovalStatus: shop.approvalStatus,
          productName: cleanName,
          categoryId: categoryId || 'grocery',
          imageUrl: finalUrl,
          price: pNum,
          discountedPrice: dNum,
          description: clampStr(description, 800),
          availability: Boolean(availability),
        });
        showToast(lang === 'hi' ? 'उत्पाद जोड़ा गया।' : 'Product added.', 'success');
      }
      navigate('/dashboard');
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Save failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="max-w-2xl mx-auto px-4 py-12"><div className="h-64 rounded-2xl bg-[#F5F7F5] animate-pulse" /></div>;
  }

  if (!shop) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <p className="text-sm text-[#4F5F55]">Please register your shop before adding products.</p>
        <Link to="/register" className="btn-3d-primary mt-4 inline-block px-5 py-2.5 rounded-xl text-sm font-semibold">
          {t('forShopkeepersBtn')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/dashboard" className="btn-3d-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold mb-4">
        <ArrowLeft className="w-4 h-4" />
        {t('navDashboard')}
      </Link>

      <h1 className="font-display font-bold text-2xl text-[#142019] mb-6">
        {isEdit ? (lang === 'hi' ? 'उत्पाद संपादित करें' : 'Edit Product') : t('addProduct')}
      </h1>

      <form onSubmit={handleSubmit} className="surface-3d rounded-3xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-medium text-[#142019] mb-1.5">
            {lang === 'hi' ? 'उत्पाद का नाम *' : 'Product Name *'}
          </label>
          <input
            required
            maxLength={120}
            value={productName}
            onChange={(e) => {
              const val = e.target.value;
              setProductName(val);
              if (!isEdit && !imageFile) {
                setAutoLocked(false);
              }
            }}
            placeholder={
              lang === 'hi'
                ? 'जैसे: समोसा, बासमती चावल, जलेबी, स्मार्टफोन...'
                : 'e.g. Samosa, Basmati Rice, Jalebi, Smartphone...'
            }
            className="w-full h-11 px-3 rounded-xl border border-[#DCE5DE] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
          <p className="mt-1 text-[11px] text-[#4B5B51] flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#16A34A] shrink-0" />
            <span>
              {lang === 'hi'
                ? 'उत्पाद का नाम लिखते ही सही फोटो अपने-आप आ जाएगी।'
                : 'A matching product photo loads automatically as you type the name.'}
            </span>
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#142019] mb-1.5">
            {lang === 'hi' ? 'श्रेणी चुनें *' : 'Product Category *'}
          </label>
          <CategoryPicker
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            lang={lang}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#142019] mb-1.5">
              {lang === 'hi' ? 'कीमत (₹) *' : 'Price (₹) *'}
            </label>
            <input required type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#142019] mb-1.5">
              {lang === 'hi' ? 'छूट कीमत (वैकल्पिक)' : 'Discounted Price (optional)'}
            </label>
            <input type="number" min="0" step="0.01" value={discountedPrice} onChange={(e) => setDiscountedPrice(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm tabular-nums" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#142019] mb-1.5">
            {lang === 'hi' ? 'उत्पाद विवरण' : 'Product Description'}
          </label>
          <textarea rows={3} maxLength={800} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 rounded-xl border border-[#E2E8E3] text-sm" />
        </div>

        {/* Automatic + Manual Product Photo Section */}
        <div className="p-4 rounded-2xl border border-[#DCE5DE] bg-[#F5F9F6] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#14532D]">
              <Sparkles className="w-4 h-4 text-[#16A34A]" />
              <span>
                {lang === 'hi' ? 'उत्पाद की फोटो (ऑटो + अपलोड)' : 'Product Photo (Auto + Upload)'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={autoSearching || productName.trim().length < 2}
                onClick={() => void handleRefreshAutoImage()}
                className="btn-3d-soft px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${autoSearching ? 'animate-spin' : ''}`} />
                <span>{lang === 'hi' ? 'ऑटो फोटो खोजें' : 'Find Photo'}</span>
              </button>
              {(previewUrl || imageUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImageUrl('');
                    setAutoLocked(true);
                    setAutoMatchedName('');
                  }}
                  className="btn-3d-soft px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer text-red-700"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'हटाएं' : 'Remove'}</span>
                </button>
              )}
            </div>
          </div>

          {autoSearching && !previewUrl ? (
            <div className="w-44 aspect-[4/3] rounded-xl bg-[#E1ECE4] animate-pulse flex items-center justify-center text-xs font-medium text-[#14532D]">
              {lang === 'hi' ? 'फोटो खोज रहे हैं...' : 'Finding photo...'}
            </div>
          ) : (previewUrl || imageUrl) ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative w-44 aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#16A34A] bg-white shadow-sm shrink-0">
                <SmartImage
                  src={previewUrl || imageUrl}
                  alt={productName || 'Preview'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-xs text-[#4B5B51] space-y-1">
                <div className="font-semibold text-[#14532D]">
                  {imageFile
                    ? lang === 'hi'
                      ? 'आपकी अपलोड की गई फोटो'
                      : 'Your uploaded photo'
                    : autoMatchedName
                    ? lang === 'hi'
                      ? `"${autoMatchedName}" के लिए ऑटो फोटो सेट हुई`
                      : `Auto-matched photo for "${autoMatchedName}"`
                    : lang === 'hi'
                    ? 'वर्तमान उत्पाद फोटो'
                    : 'Current product photo'}
                </div>
                <p>
                  {lang === 'hi'
                    ? 'दूसरी फोटो चुनें या नीचे से अपनी असली फोटो अपलोड करें।'
                    : 'Pick another suggestion below or upload your own photo.'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#4B5B51]">
              {lang === 'hi'
                ? 'ऊपर उत्पाद का नाम लिखें — फोटो अपने-आप यहाँ आ जाएगी।'
                : 'Type the product name above and a matching photo will appear here automatically.'}
            </p>
          )}

          {autoOptions.length > 1 && !imageFile && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4B5B51]">
                {lang === 'hi' ? 'अन्य फोटो विकल्प चुनें:' : 'Other suggested photos:'}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {autoOptions.map((opt) => {
                  const selected = imageUrl === opt.url;
                  return (
                    <button
                      key={opt.url}
                      type="button"
                      title={opt.title}
                      onClick={() => {
                        setImageUrl(opt.url);
                        setAutoLocked(true);
                        setAutoMatchedName(productName.trim());
                      }}
                      className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                        selected
                          ? 'border-[#14532D] ring-2 ring-[#FACC15]'
                          : 'border-[#DCE5DE] hover:border-[#16A34A]'
                      }`}
                    >
                      <SmartImage
                        src={opt.url}
                        alt={opt.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="block p-3.5 rounded-xl border border-dashed border-[#16A34A]/60 bg-white cursor-pointer hover:bg-[#EEF5F0] transition-colors">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#14532D]">
              <Upload className="w-4 h-4 shrink-0" />
              <span>
                {imageFile
                  ? imageFile.name
                  : lang === 'hi'
                  ? 'या अपनी असली फोटो अपलोड करें (JPG, PNG, WebP)'
                  : 'Or upload your own photo (JPG, PNG, WebP)'}
              </span>
            </div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setImageFile(file);
                if (file) setAutoLocked(true);
              }}
            />
          </label>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#142019] cursor-pointer">
          <input type="checkbox" checked={availability} onChange={(e) => setAvailability(e.target.checked)} className="w-4 h-4 accent-[#14532D]" />
          <span>{lang === 'hi' ? 'स्टॉक में उपलब्ध' : 'Available in stock'}</span>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="btn-3d-primary w-full min-h-[48px] rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer"
        >
          {busy ? t('loading') : lang === 'hi' ? 'उत्पाद सहेजें' : 'Save Product'}
        </button>
      </form>
    </div>
  );
}
