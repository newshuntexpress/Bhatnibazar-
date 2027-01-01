import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit3, Trash2, Store, LogOut, ExternalLink, Lock, ShieldCheck, Camera, Maximize2, Minimize2, Copy } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import {
  deleteProductRecord,
  fetchActiveCategories,
  fetchActiveSubscriptionPlans,
  fetchMyBanners,
  fetchMyProducts,
  fetchMyShops,
  fetchMySubscriptionPayments,
  fetchPaymentSettings,
  fetchShopMetrics,
  updateShopProfile,
} from '../lib/firestoreService';
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  type PaymentSettings,
  type SubscriptionPayment,
  type SubscriptionPlan,
} from '../lib/subscription';
import { CATEGORY_IMAGES, DEFAULT_CATEGORIES, getCategoryImageFallback, getCategoryLabel } from '../lib/categories';
import { getShopkeeperUniqueId } from '../lib/geo';
import { calculateProfileCompletion, formatFirestoreSaveError, formatINR } from '../lib/validation';
import type { Banner, Category, Product, Shop } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { SmartImage } from '../components/SmartImage';
import { CategoryIcon } from '../components/CategoryIcon';
import { SubscriptionRenewPanel } from '../components/SubscriptionRenewPanel';
import { deleteMediaIfOwned, uploadCompressedImage } from '../lib/imageCompression';
import { ShopBannerManager } from '../components/ShopBannerManager';

export function DashboardPage() {
  const { lang, t } = useLanguage();
  const { user, authReady, logout, changePassword, resendVerification, reloadCurrentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageMeta('Shopkeeper Dashboard – Bhatni Bazar', 'Manage your shop profile, opening hours, products, and account settings.');

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shop, setShop] = useState<Shop | null>(null);
  const [views, setViews] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [myBanners, setMyBanners] = useState<Banner[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_SUBSCRIPTION_PLANS);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [myPayments, setMyPayments] = useState<SubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [bannerFit, setBannerFit] = useState<'cover' | 'contain'>('cover');
  const [confirmRemoveBanner, setConfirmRemoveBanner] = useState(false);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/login');
      return;
    }
    let active = true;
    Promise.all([
      fetchActiveCategories(),
      fetchMyShops(user.uid),
      fetchMyProducts(user.uid),
      fetchActiveSubscriptionPlans(),
      fetchPaymentSettings(),
      fetchMySubscriptionPayments(user.uid),
      fetchMyBanners(user.uid).catch(() => [] as Banner[]),
    ])
      .then(async ([cats, myShops, myProducts, activePlans, payCfg, payHistory, bannersList]) => {
        if (!active) return;
        setCategories(cats);
        setPlans(activePlans);
        setPaymentSettings(payCfg);
        setMyPayments(payHistory);
        setMyBanners(bannersList);
        const primary = myShops[0] || null;
        setShop(primary);
        setProducts(myProducts);
        if (primary) {
          const v = await fetchShopMetrics(primary.shopId);
          if (active) setViews(v);
        }
      })
      .catch((err) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Failed to load dashboard.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, navigate]);

  const reloadPaymentsAndShop = async () => {
    if (!user) return;
    const [myShops, payHistory] = await Promise.all([
      fetchMyShops(user.uid),
      fetchMySubscriptionPayments(user.uid),
    ]);
    setShop(myShops[0] || null);
    setMyPayments(payHistory);
  };

  const reloadMyBanners = async () => {
    if (!user) return;
    const list = await fetchMyBanners(user.uid).catch(() => [] as Banner[]);
    setMyBanners(list);
  };

  const handleToggleOpen = async () => {
    if (!shop) return;
    if (!user?.emailVerified) {
      showToast(
        lang === 'hi'
          ? 'दुकान की स्थिति बदलने से पहले अपना ईमेल सत्यापित करें।'
          : 'Please verify your email before updating shop status.',
        'error'
      );
      return;
    }
    if (shop.approvalStatus === 'blocked') {
      showToast(
        lang === 'hi'
          ? 'यह दुकान एडमिन द्वारा ब्लॉक की गई है, इसलिए इसे अपडेट नहीं किया जा सकता।'
          : 'This shop is blocked by an administrator and cannot be updated.',
        'error'
      );
      return;
    }
    const next = !shop.isOpen;
    try {
      await updateShopProfile(shop.shopId, { isOpen: next });
      setShop({ ...shop, isOpen: next });
      showToast(next ? (lang === 'hi' ? 'दुकान खुली सेट हो गई।' : 'Shop marked Open.') : (lang === 'hi' ? 'दुकान बंद सेट हो गई।' : 'Shop marked Closed.'), 'success');
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Update failed.'), 'error');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductRecord(productId);
      setConfirmDeleteId(null);
      setProducts((prev) => prev.filter((p) => p.productId !== productId));
      showToast(lang === 'hi' ? 'उत्पाद हटाया गया।' : 'Product deleted.', 'success');
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Delete failed.'), 'error');
    }
  };

  const handleShopBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !shop) return;
    if (!user?.emailVerified) {
      showToast(
        lang === 'hi'
          ? 'दुकान का बैनर बदलने से पहले अपना ईमेल सत्यापित करें।'
          : 'Please verify your email before uploading a shop banner.',
        'error'
      );
      return;
    }
    if (shop.approvalStatus === 'blocked') {
      showToast(
        lang === 'hi'
          ? 'यह दुकान ब्लॉक की गई है, इसलिए बैनर अपडेट नहीं हो सकता।'
          : 'This shop is blocked and cannot update its banner.',
        'error'
      );
      return;
    }
    setBannerBusy(true);
    try {
      const oldBanner = shop.bannerUrl;
      const uploaded = await uploadCompressedImage(file, 'shop', 1200);
      await updateShopProfile(shop.shopId, { bannerUrl: uploaded });
      if (oldBanner && oldBanner !== uploaded) {
        void deleteMediaIfOwned(oldBanner);
      }
      setShop({ ...shop, bannerUrl: uploaded });
      setConfirmRemoveBanner(false);
      showToast(
        lang === 'hi'
          ? 'दुकान का बैनर अपडेट हो गया!'
          : 'Shop banner updated!',
        'success'
      );
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Banner upload failed.'), 'error');
    } finally {
      setBannerBusy(false);
    }
  };

  const handleRemoveShopBanner = async () => {
    if (!shop || !shop.bannerUrl) return;
    if (!user?.emailVerified || shop.approvalStatus === 'blocked') return;
    setBannerBusy(true);
    try {
      const oldBanner = shop.bannerUrl;
      await updateShopProfile(shop.shopId, { bannerUrl: '' });
      void deleteMediaIfOwned(oldBanner);
      setShop({ ...shop, bannerUrl: '' });
      setConfirmRemoveBanner(false);
      showToast(
        lang === 'hi' ? 'दुकान का बैनर हटाया गया।' : 'Shop banner removed.',
        'success'
      );
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Failed to remove banner.'), 'error');
    } finally {
      setBannerBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    setPassBusy(true);
    try {
      await changePassword(currPass, newPass);
      setCurrPass('');
      setNewPass('');
      showToast(lang === 'hi' ? 'पासवर्ड सफलतापूर्वक बदल गया।' : 'Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change password.', 'error');
    } finally {
      setPassBusy(false);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-32 rounded-2xl bg-[#F5F7F5] animate-pulse" />
      </div>
    );
  }

  const isPasswordProvider = user?.providerData.some((p) => p.providerId === 'password');
  const statusLabel = shop
    ? shop.approvalStatus === 'approved'
      ? t('statusApproved')
      : shop.approvalStatus === 'rejected'
      ? t('statusRejected')
      : shop.approvalStatus === 'blocked'
      ? t('statusBlocked')
      : t('statusPending')
    : '—';

  const normalizedShopCatId = shop?.categoryId?.trim().toLowerCase() || '';
  const shopCategory = shop
    ? categories.find((c) => c.categoryId.trim().toLowerCase() === normalizedShopCatId)
    : undefined;
  const shopCatDefault = shop ? getCategoryImageFallback(shop.categoryId) : '';
  const shopCatThumb = shop
    ? shopCategory?.imageUrl || shopCatDefault
    : '';
  const latestShopBanner =
    myBanners.find((b) => b.isActive && (!b.approvalStatus || b.approvalStatus === 'approved') && b.imageUrl) ||
    myBanners.find((b) => b.imageUrl) ||
    null;
  const shopPrimaryBanner = shop
    ? shop.bannerUrl || latestShopBanner?.imageUrl || shop.photoUrls?.[0] || ''
    : '';
  const heroBannerSrc = shopPrimaryBanner || shopCatThumb;
  const bannerSourceKind: 'shop_banner' | 'promo_banner' | 'shop_photo' | 'category_default' = shop?.bannerUrl
    ? 'shop_banner'
    : latestShopBanner?.imageUrl
    ? 'promo_banner'
    : shop?.photoUrls?.[0]
    ? 'shop_photo'
    : 'category_default';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Shop Banner & Identity Hero Card */}
      <div className="surface-3d rounded-3xl overflow-hidden border border-[#DCE5DE]">
        {shop && (
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/8] max-h-[360px] min-h-[190px] bg-[#0F2A1D] overflow-hidden">
            {bannerFit === 'contain' && (
              <SmartImage
                src={heroBannerSrc}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-45"
              />
            )}
            <SmartImage
              src={heroBannerSrc}
              alt={bannerSourceKind !== 'category_default' ? shop.shopName : getCategoryLabel(categories, shop.categoryId, lang)}
              referrerPolicy="no-referrer"
              className={`relative z-[1] w-full h-full transition-all duration-300 ${
                bannerFit === 'contain'
                  ? 'object-contain object-center'
                  : 'object-cover object-center'
              }`}
              loadingFallback={
                shopCatDefault ? (
                  <img
                    src={shopCatDefault}
                    alt={getCategoryLabel(categories, shop.categoryId, lang)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : null
              }
              fallback={
                shopCatDefault ? (
                  <img
                    src={shopCatDefault}
                    alt={getCategoryLabel(categories, shop.categoryId, lang)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : null
              }
            />
            <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/45 via-transparent to-black/15" />

            {bannerSourceKind === 'promo_banner' && latestShopBanner && (
              <div className="absolute bottom-3 left-3 z-[3] max-w-[75%] px-3 py-1.5 rounded-xl bg-black/55 backdrop-blur-sm text-white border border-white/15">
                <div className="text-xs sm:text-sm font-display font-bold truncate">
                  {lang === 'hi' && latestShopBanner.titleHindi ? latestShopBanner.titleHindi : latestShopBanner.title}
                </div>
                {latestShopBanner.subtitle && (
                  <div className="text-[11px] text-white/85 truncate">{latestShopBanner.subtitle}</div>
                )}
              </div>
            )}

            {bannerSourceKind === 'category_default' && (
              <span className="absolute bottom-3 left-3 z-[3] px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium border border-white/15">
                {lang === 'hi'
                  ? `${getCategoryLabel(categories, shop.categoryId, lang)} · डिफ़ॉल्ट फोटो`
                  : `${getCategoryLabel(categories, shop.categoryId, lang)} · Default Photo`}
              </span>
            )}

            {/* Banner Action Controls */}
            <div className="absolute top-3 right-3 z-[3] flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBannerFit((prev) => (prev === 'cover' ? 'contain' : 'cover'))}
                title={
                  bannerFit === 'cover'
                    ? lang === 'hi'
                      ? 'पूरा फोटो दिखाएं (Fit)'
                      : 'Fit whole image'
                    : lang === 'hi'
                    ? 'स्क्रीन भरकर दिखाएं (Fill)'
                    : 'Fill banner area'
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/75 backdrop-blur-sm text-white text-xs font-semibold border border-white/20 cursor-pointer transition-colors"
              >
                {bannerFit === 'cover' ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'पूरा दिखाएं' : 'Fit'}</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'ऑटो फिल' : 'Fill'}</span>
                  </>
                )}
              </button>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#fde047] text-[#14532D] text-xs font-bold shadow cursor-pointer transition-colors ${
                  bannerBusy || shop.approvalStatus === 'blocked' ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {bannerBusy
                    ? lang === 'hi'
                      ? 'अपलोड...'
                      : 'Saving...'
                    : bannerSourceKind === 'shop_banner'
                    ? lang === 'hi'
                      ? 'बैनर बदलें'
                      : 'Change Banner'
                    : lang === 'hi'
                    ? 'दुकान बैनर लगाएं'
                    : 'Upload Banner'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={bannerBusy || shop.approvalStatus === 'blocked'}
                  onChange={handleShopBannerUpload}
                />
              </label>
              {bannerSourceKind === 'shop_banner' &&
                (confirmRemoveBanner ? (
                  <div className="inline-flex items-center gap-1 bg-black/70 backdrop-blur-sm p-1 rounded-xl border border-white/20">
                    <button
                      type="button"
                      disabled={bannerBusy}
                      onClick={handleRemoveShopBanner}
                      className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {lang === 'hi' ? 'हटाएं' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveBanner(false)}
                      className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      {lang === 'hi' ? 'नहीं' : 'No'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={bannerBusy || shop.approvalStatus === 'blocked'}
                    onClick={() => setConfirmRemoveBanner(true)}
                    aria-label={lang === 'hi' ? 'बैनर हटाएं' : 'Remove banner'}
                    title={lang === 'hi' ? 'दुकान बैनर हटाएं' : 'Remove shop banner'}
                    className="inline-flex items-center justify-center p-2 rounded-xl bg-black/60 hover:bg-red-600 backdrop-blur-sm text-white border border-white/20 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ))}
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {shop && (
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-[#EEF3EF] border-2 border-white ring-1 ring-[#DCE5DE] shadow-md shrink-0 flex items-center justify-center"
                title={getCategoryLabel(categories, shop.categoryId, lang)}
              >
                <SmartImage
                  src={heroBannerSrc}
                  alt={bannerSourceKind !== 'category_default' ? shop.shopName : getCategoryLabel(categories, shop.categoryId, lang)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  loadingFallback={
                    shopCatDefault ? (
                      <img
                        src={shopCatDefault}
                        alt={getCategoryLabel(categories, shop.categoryId, lang)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CategoryIcon name={shopCategory?.icon || 'Store'} className="w-6 h-6 text-[#14532D]" />
                    )
                  }
                  fallback={
                    shopCatDefault ? (
                      <img
                        src={shopCatDefault}
                        alt={getCategoryLabel(categories, shop.categoryId, lang)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CategoryIcon name={shopCategory?.icon || 'Store'} className="w-6 h-6 text-[#14532D]" />
                    )
                  }
                />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display font-bold text-xl sm:text-3xl text-[#142019] truncate">
                {shop ? shop.shopName : t('navDashboard')}
              </h1>
              <p className="text-xs sm:text-sm text-[#4F5F55] mt-0.5 truncate">
                {shop ? `${getCategoryLabel(categories, shop.categoryId, lang)} · ` : ''}
                {user?.email}
              </p>
              {shop && (
                <button
                  type="button"
                  onClick={() => {
                    const id = getShopkeeperUniqueId(shop);
                    navigator.clipboard?.writeText(id).then(
                      () =>
                        showToast(
                          lang === 'hi' ? `Unique ID (${id}) कॉपी हो गई!` : `Unique ID (${id}) copied!`,
                          'success'
                        ),
                      () => {}
                    );
                  }}
                  title={lang === 'hi' ? 'Shopkeeper ID कॉपी करने के लिए क्लिक करें' : 'Click to copy Shopkeeper ID'}
                  className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF5F0] hover:bg-[#E1EEE5] border border-[#CFE0D4] text-[11px] font-mono font-bold text-[#14532D] cursor-pointer transition-colors"
                >
                  <span>ID: {getShopkeeperUniqueId(shop)}</span>
                  <Copy className="w-3 h-3 text-[#16A34A]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {shop && shop.approvalStatus === 'approved' && (
              <Link
                to={`/shop/${shop.slug}`}
                className="btn-3d-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold"
              >
                <ExternalLink className="w-4 h-4" />
                {t('viewShop')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/'))}
              className="btn-3d-danger inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t('logout')}
            </button>
          </div>
        </div>
      </div>

      {user && !user.emailVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <span>
              {lang === 'hi'
                ? 'आपका ईमेल अभी सत्यापित नहीं है। दुकान और उत्पाद अपडेट करने के लिए कृपया ईमेल सत्यापित करें।'
                : 'Your email is not verified yet. Please verify your email before editing your shop or adding products.'}
            </span>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                resendVerification()
                  .then(() => showToast('Verification email sent.', 'success'))
                  .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to send email.', 'error'))
              }
              className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Resend
            </button>
            <button
              type="button"
              onClick={() =>
                reloadCurrentUser()
                  .then(() => showToast('Status refreshed.', 'info'))
                  .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to refresh status.', 'error'))
              }
              className="btn-3d-amber px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>
      )}

      {!shop ? (
        <div className="surface-3d rounded-3xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
            <Store className="w-6 h-6" />
          </div>
          <h2 className="font-display font-semibold text-xl text-[#142019]">
            {lang === 'hi' ? 'आपकी कोई दुकान अभी पंजीकृत नहीं है' : 'No shop registered yet'}
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5B51]">
            {lang === 'hi'
              ? 'ग्राहकों तक पहुँचने के लिए अपनी दुकान जोड़ें।'
              : 'Create your shop profile to start listing products.'}
          </p>
          <Link
            to="/register"
            className="btn-3d-primary mt-5 inline-block px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            {t('forShopkeepersBtn')}
          </Link>
        </div>
      ) : (
        <>
          {/* Overview KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label={t('productsCount')} value={String(products.length)} />
            <StatCard label={t('profileViews')} value={String(views)} />
            <StatCard label={t('shopStatus')} value={statusLabel} />
            <StatCard label={t('profileCompletion')} value={`${calculateProfileCompletion(shop)}%`} />
          </div>

          {shop.approvalStatus === 'blocked' && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm">
              {lang === 'hi'
                ? 'आपकी दुकान एडमिन द्वारा ब्लॉक की गई है। सहायता के लिए संपर्क पेज से एडमिन से बात करें।'
                : 'Your shop has been blocked by an administrator. Editing and status toggles are disabled until it is unblocked.'}
            </div>
          )}

          {/* Subscription Validity & UPI Renewal Panel */}
          {user && (
            <SubscriptionRenewPanel
              shop={shop}
              ownerUid={user.uid}
              plans={plans}
              settings={paymentSettings}
              payments={myPayments}
              onPaymentSubmitted={reloadPaymentsAndShop}
            />
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl surface-3d">
            <Link
              to="/dashboard/products/new"
              className="btn-3d-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              {t('addProduct')}
            </Link>
            <Link
              to="/dashboard/edit-shop"
              className="btn-3d-soft inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              <Edit3 className="w-4 h-4" />
              {t('editShop')}
            </Link>
            <button
              type="button"
              disabled={shop.approvalStatus === 'blocked'}
              onClick={handleToggleOpen}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                shop.isOpen ? 'btn-3d-fresh' : 'btn-3d-soft'
              }`}
            >
              {shop.isOpen ? t('openNow') : t('closedNow')}
            </button>
          </div>

          {/* Shopkeeper Promotional Banners */}
          {user && (
            <ShopBannerManager
              shop={shop}
              ownerUid={user.uid}
              emailVerified={Boolean(user.emailVerified)}
              banners={myBanners}
              onChanged={reloadMyBanners}
            />
          )}

          {/* Categories Strip with Images */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl text-[#142019]">
                {t('shopCategories')} ({categories.length})
              </h2>
              <span className="text-xs text-[#4B5B51]">
                {lang === 'hi'
                  ? 'प्रोडक्ट जोड़ने के लिए श्रेणी चुनें'
                  : 'Tap a category to add a product'}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
              {categories.map((cat) => {
                const defaultCatImg = getCategoryImageFallback(cat.categoryId);
                const thumb = cat.imageUrl || defaultCatImg;
                const isOwn = cat.categoryId.trim().toLowerCase() === normalizedShopCatId;
                return (
                  <Link
                    key={cat.categoryId}
                    to={`/dashboard/products/new?category=${cat.categoryId}`}
                    className={`group card-3d rounded-2xl p-2 flex flex-col items-center text-center gap-1.5 ${
                      isOwn ? 'ring-2 ring-[#16A34A] bg-[#ECFDF3]/50' : ''
                    }`}
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] flex items-center justify-center shrink-0">
                      <SmartImage
                        src={thumb}
                        alt={lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loadingFallback={
                          <img
                            src={defaultCatImg}
                            alt={lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        }
                        fallback={
                          <img
                            src={defaultCatImg}
                            alt={lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        }
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#142019] leading-tight line-clamp-2">
                      {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Products Grid */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-xl text-[#142019]">
                {t('productsCount')} ({products.length})
              </h2>
              <Link
                to="/dashboard/products/new"
                className="btn-3d-soft px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold"
              >
                + {t('addProduct')}
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="surface-3d rounded-3xl p-8 text-center text-sm text-[#4F5F55]">
                {t('noProductsFound')}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.map((p) => {
                  const pCat = categories.find((c) => c.categoryId === p.categoryId);
                  const pCatThumb = pCat?.imageUrl || CATEGORY_IMAGES[p.categoryId] || '';
                  return (
                  <div key={p.productId} className="card-3d rounded-2xl overflow-hidden flex flex-col">
                    <div className="aspect-[16/10] bg-[#F5F7F5]">
                      {p.imageUrl ? (
                        <SmartImage
                          src={p.imageUrl}
                          alt={p.productName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          fallback={
                            pCatThumb ? (
                              <SmartImage
                                src={pCatThumb}
                                alt={getCategoryLabel(categories, p.categoryId, lang)}
                                className="w-full h-full object-cover opacity-85"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-[#4F5F55]">
                                {getCategoryLabel(categories, p.categoryId, lang)}
                              </div>
                            )
                          }
                        />
                      ) : pCatThumb ? (
                        <SmartImage
                          src={pCatThumb}
                          alt={getCategoryLabel(categories, p.categoryId, lang)}
                          className="w-full h-full object-cover opacity-85"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-[#4F5F55]">
                          {getCategoryLabel(categories, p.categoryId, lang)}
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center gap-1.5 text-xs text-[#4F5F55]">
                        {pCatThumb && (
                          <span className="w-5 h-5 rounded overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] shrink-0 block">
                            <SmartImage
                              src={pCatThumb}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </span>
                        )}
                        <span className="truncate">
                          {getCategoryLabel(categories, p.categoryId, lang)} · {p.availability ? t('inStock') : t('outOfStock')}
                        </span>
                      </div>
                      <h3 className="font-display font-semibold text-base text-[#142019] mt-1 truncate">
                        {p.productName}
                      </h3>
                      <div className="mt-1 text-sm font-bold text-[#14532D] tabular-nums">
                        {formatINR(p.discountedPrice > 0 ? p.discountedPrice : p.price)}
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#DCE5DE] flex gap-2.5">
                        <Link
                          to={`/dashboard/products/${p.productId}/edit`}
                          className="btn-3d-soft flex-1 min-h-[38px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                        {confirmDeleteId === p.productId ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.productId)}
                              className="btn-3d-danger min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              {lang === 'hi' ? 'हटाएं' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="btn-3d-soft min-h-[38px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                              {lang === 'hi' ? 'नहीं' : 'No'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.productId)}
                            className="btn-3d-danger min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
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
        </>
      )}

      {/* Change Password Section (Email/Password Accounts) */}
      {isPasswordProvider && (
        <section className="max-w-md surface-3d rounded-3xl p-6">
          <h2 className="font-display font-semibold text-lg text-[#142019] flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-[#14532D]" />
            {lang === 'hi' ? 'पासवर्ड बदलें' : 'Change Password'}
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              required
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              placeholder={lang === 'hi' ? 'वर्तमान पासवर्ड' : 'Current Password'}
              className="input-3d w-full h-11 px-3 rounded-xl text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder={lang === 'hi' ? 'नया पासवर्ड (कम से कम 6 अक्षर)' : 'New Password (min 6 chars)'}
              className="input-3d w-full h-11 px-3 rounded-xl text-sm"
            />
            <button
              type="submit"
              disabled={passBusy}
              className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {passBusy ? t('loading') : lang === 'hi' ? 'पासवर्ड अपडेट करें' : 'Update Password'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-3d rounded-2xl p-5">
      <div className="text-xs font-medium text-[#4B5B51]">{label}</div>
      <div className="mt-1.5 font-display font-bold text-2xl text-[#082F49] tabular-nums">
        {value}
      </div>
    </div>
  );
}
