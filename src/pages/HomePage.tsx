import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Store, ChevronRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { CATEGORY_IMAGES, DEFAULT_CATEGORIES, HERO_IMAGE } from '../lib/categories';
import { fetchActiveBanners, fetchActiveCategories, fetchApprovedShops, fetchMyShops, fetchPublicProducts } from '../lib/firestoreService';
import type { Banner, Category, Product, Shop } from '../lib/types';
import { isValidPincode } from '../lib/validation';
import { usePageMeta } from '../lib/seo';
import { CategoryIcon } from '../components/CategoryIcon';
import { ShopCard } from '../components/ShopCard';
import { ProductCard } from '../components/ProductCard';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { GoogleButton } from '../components/GoogleButton';
import { SmartImage } from '../components/SmartImage';

export function HomePage() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, loginWithGoogle } = useAuth();

  usePageMeta(
    'Bhatni Bazar – Your Local Market, Just One Click Away',
    'Discover approved local shops, products, and services in Bhatni and nearby areas by PIN code or live location. Connect directly via WhatsApp, phone, or directions.'
  );

  const [pin, setPin] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [featuredShops, setFeaturedShops] = useState<Shop[]>([]);
  const [recentShops, setRecentShops] = useState<Shop[]>([]);
  const [latestProducts, setLatestProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleShopkeeperGoogle = async () => {
    setGoogleBusy(true);
    try {
      const loggedIn = await loginWithGoogle();
      const myShops = await fetchMyShops(loggedIn.uid).catch(() => []);
      if (myShops.length > 0) {
        showToast(lang === 'hi' ? 'स्वागत है! डैशबोर्ड खुल रहा है।' : 'Welcome back! Opening your dashboard.', 'success');
        navigate('/dashboard');
      } else {
        showToast(lang === 'hi' ? 'Google लॉगिन सफल! अब अपनी दुकान जोड़ें।' : 'Signed in with Google! Now add your shop.', 'success');
        navigate('/register');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        showToast(lang === 'hi' ? 'लॉगिन विंडो बंद की गई।' : 'Sign-in popup closed.', 'info');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        showToast(
          lang === 'hi'
            ? `डोमेन "${host}" Firebase Authorized domains में जुड़ा नहीं है।`
            : `Domain "${host}" is not added to Firebase Authorized domains yet.`,
          'error'
        );
      } else {
        showToast(err instanceof Error ? err.message : 'Google login failed.', 'error');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchActiveCategories(),
      fetchApprovedShops({ featuredOnly: true, pageLimit: 6 }).catch(() => [] as Shop[]),
      fetchApprovedShops({ pageLimit: 6 }).catch(() => [] as Shop[]),
      fetchPublicProducts({ pageLimit: 8 }).catch(() => [] as Product[]),
      fetchActiveBanners(),
    ]).then(([cats, feat, recent, prods, bns]) => {
      if (!active) return;
      setCategories(cats);
      setFeaturedShops(feat);
      setRecentShops(recent);
      setLatestProducts(prods);
      setBanners(bns);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.replace(/\D/g, '');
    const cleanQ = searchTerm.trim();
    if (cleanPin && !isValidPincode(cleanPin)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही 6 अंकों का पिन कोड दर्ज करें।'
          : 'Please enter a valid 6-digit PIN code.',
        'error'
      );
      return;
    }
    const params = new URLSearchParams();
    if (cleanPin) params.set('pin', cleanPin);
    if (cleanQ) params.set('q', cleanQ);
    navigate(`/search?${params.toString()}`);
  };

  const visualCategories = ['grocery', 'clothing', 'sweets', 'mobile']
    .map((id) => categories.find((c) => c.categoryId === id))
    .filter((c): c is Category => Boolean(c));

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#082F49] overflow-hidden">
        <img
          src={HERO_IMAGE}
          alt={t('brand')}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#082F49] via-[#0F4C5C]/85 to-[#1E3A5F]/65" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#FCD34D] tracking-wide mb-3 drop-shadow-sm">
              {t('tagline')}
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-5xl text-[#FFFDF5] leading-[1.12] tracking-tight text-balance drop-shadow-sm">
              {t('heroHeading')}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#E0F2FE] leading-relaxed max-w-xl">
              {t('heroSubtitle')}
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-8 max-w-3xl bg-gradient-to-b from-white to-[#F0F9FF] border border-[#BAE6FD] shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_4px_0_#7DD3FC,0_14px_28px_-10px_rgba(8,47,73,0.48)] p-2.5 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <div className="sm:col-span-4 relative">
              <MapPin className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={t('pinPlaceholder')}
                aria-label={t('pinPlaceholder')}
                className="w-full h-12 pl-10 pr-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-sm text-[#0C4A6E] placeholder:text-[#0369A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0284C7] tabular-nums shadow-inner"
              />
            </div>

            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-[#0369A1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('productSearchPlaceholder')}
                aria-label={t('productSearchPlaceholder')}
                className="w-full h-12 pl-10 pr-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-sm text-[#0C4A6E] placeholder:text-[#0369A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0284C7] shadow-inner"
              />
            </div>

            <button
              type="submit"
              className="sm:col-span-3 h-12 rounded-xl font-bold text-sm whitespace-nowrap px-4 cursor-pointer bg-gradient-to-b from-[#FB923C] to-[#EA580C] text-white border border-[#C2410C] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_4px_0_#9A3412,0_10px_20px_-6px_rgba(154,52,18,0.45)] transition-all hover:brightness-105 hover:-translate-y-[1.5px] active:translate-y-[2.5px] active:shadow-[0_1.5px_0_#9A3412]"
            >
              {t('searchBtn')}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-3.5">
            <Link
              to="/nearby?auto=1"
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap text-white bg-gradient-to-b from-[#0EA5E9]/35 to-[#0369A1]/30 border border-[#7DD3FC]/60 shadow-[0_1px_0_rgba(255,255,255,0.28)_inset,0_3px_0_rgba(8,47,73,0.68),0_10px_18px_-6px_rgba(8,47,73,0.42)] backdrop-blur-sm transition-all hover:-translate-y-[1.5px] hover:from-[#0EA5E9]/45 hover:to-[#0369A1]/38 active:translate-y-[2px]"
            >
              <MapPin className="w-4 h-4 text-[#FCD34D]" />
              <span>{t('useLocationBtn')}</span>
            </Link>
            <Link
              to="/shops"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap text-[#FFFDF5] bg-gradient-to-b from-white/24 to-white/12 border border-[#FDE68A]/55 shadow-[0_1px_0_rgba(255,255,255,0.26)_inset,0_3px_0_rgba(8,47,73,0.68),0_10px_18px_-6px_rgba(8,47,73,0.42)] backdrop-blur-sm transition-all hover:-translate-y-[1.5px] hover:from-white/32 hover:to-white/18 active:translate-y-[2px]"
            >
              <span>{t('navShops')}</span>
              <ArrowRight className="w-4 h-4 text-[#FDE68A]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Admin & Shopkeeper Promotional Banners */}
      {banners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10">
          <div
            className={`grid gap-4 ${
              banners.length === 1
                ? 'grid-cols-1 max-w-4xl mx-auto'
                : banners.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {banners.slice(0, 6).map((b) => (
              <Link
                key={b.bannerId}
                to={b.targetUrl || '/shops'}
                className="relative card-3d rounded-2xl overflow-hidden aspect-[16/7] bg-[#14532D] block group"
              >
                <SmartImage
                  src={b.imageUrl}
                  alt={lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-85 group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent p-5 flex flex-col justify-end text-white">
                  {b.shopName && (
                    <span className="self-start mb-1.5 px-2 py-0.5 rounded-lg bg-[#FACC15] text-[#14532D] text-[10px] font-bold">
                      {b.shopName}
                    </span>
                  )}
                  <h2 className="font-display font-bold text-lg sm:text-xl leading-tight line-clamp-1">
                    {lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                  </h2>
                  {b.subtitle && <p className="text-xs sm:text-sm text-white/85 mt-1 line-clamp-1">{b.subtitle}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Shop Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#142019]">
            {t('shopCategories')}
          </h2>
          <Link
            to="/categories"
            className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            {t('viewAll')}
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 4 Editorial Visual Category Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-7">
          {visualCategories.map((cat) => (
            <Link
              key={cat.categoryId}
              to={`/shops?category=${cat.categoryId}`}
              className="group card-3d relative rounded-2xl overflow-hidden aspect-[4/3]"
            >
              <SmartImage
                src={cat.imageUrl || CATEGORY_IMAGES[cat.categoryId] || ''}
                alt={lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300"
                fallback={
                  <div className="w-full h-full flex items-center justify-center bg-[#EEF3EF] text-[#14532D]">
                    <CategoryIcon name={cat.icon} className="w-10 h-10" />
                  </div>
                }
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 text-white drop-shadow-sm">
                <div className="font-display font-semibold text-base sm:text-lg leading-tight">
                  {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                </div>
                <div className="text-xs text-white/85">
                  {lang === 'hi' ? cat.nameEnglish : cat.nameHindi}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Remaining Category Links */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {categories
            .filter((c) => !['grocery', 'clothing', 'sweets', 'mobile'].includes(c.categoryId))
            .slice(0, 12)
            .map((cat) => {
              const thumb = cat.imageUrl || CATEGORY_IMAGES[cat.categoryId] || '';
              return (
                <Link
                  key={cat.categoryId}
                  to={`/shops?category=${cat.categoryId}`}
                  className="card-3d flex items-center gap-2.5 p-3 rounded-xl min-h-[60px]"
                >
                  {thumb ? (
                    <span className="w-9 h-9 rounded-lg overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] shrink-0 block">
                      <SmartImage
                        src={thumb}
                        alt={lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                        className="w-full h-full object-cover"
                        fallback={
                          <span className="w-full h-full icon-3d text-[#14532D] flex items-center justify-center">
                            <CategoryIcon name={cat.icon} className="w-4 h-4" />
                          </span>
                        }
                      />
                    </span>
                  ) : (
                    <span className="w-9 h-9 rounded-lg icon-3d text-[#14532D] flex items-center justify-center shrink-0">
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-semibold text-[#142019] truncate">
                    {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                  </span>
                </Link>
              );
            })}
        </div>
      </section>

      {/* Featured & Recent Shops */}
      <section className="bg-[#F5F7F5] py-12 sm:py-16 border-y border-[#E2E8E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#142019]">
              {featuredShops.length > 0 ? t('featuredShops') : t('recentShops')}
            </h2>
            <Link
              to="/shops"
              className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {t('viewAll')}
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 rounded-2xl bg-white border border-[#E2E8E3] animate-pulse" />
              ))}
            </div>
          ) : (featuredShops.length > 0 ? featuredShops : recentShops).length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(featuredShops.length > 0 ? featuredShops : recentShops).map((shop) => (
                <ShopCard key={shop.shopId} shop={shop} categories={categories} />
              ))}
            </div>
          ) : (
            <div className="surface-3d rounded-3xl p-8 sm:p-12 text-center">
              <div className="w-14 h-14 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-4">
                <Store className="w-7 h-7" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#142019]">
                {t('noShopsFound')}
              </h3>
              <p className="mt-2 text-sm text-[#4B5B51] max-w-md mx-auto">
                {t('noShopsCta')}
              </p>
              <Link
                to="/register"
                className="btn-3d-primary mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                {t('forShopkeepersBtn')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Latest Products (rendered when live products exist) */}
      {latestProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#142019]">
              {t('latestProducts')}
            </h2>
            <Link
              to="/products"
              className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {t('viewAll')}
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {latestProducts.map((product) => {
              const ownerShop =
                featuredShops.find((s) => s.shopId === product.shopId) ||
                recentShops.find((s) => s.shopId === product.shopId);
              return (
                <ProductCard
                  key={product.productId}
                  product={product}
                  categories={categories}
                  phone={ownerShop?.phone}
                  whatsapp={ownerShop?.whatsapp}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Shopkeeper CTA Strip with 1-click Google Login */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="bg-gradient-to-tr from-[#082F49] via-[#0F4C5C] to-[#1E3A5F] border border-[#7DD3FC]/25 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_14px_34px_-12px_rgba(8,47,73,0.5)] rounded-3xl text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#FFFDF5] text-balance drop-shadow-sm">
              {t('forShopkeepersTitle')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#E0F2FE] leading-relaxed">
              {t('forShopkeepersDesc')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0 lg:min-w-[380px]">
            {!user ? (
              <div className="sm:w-60">
                <GoogleButton
                  onClick={handleShopkeeperGoogle}
                  loading={googleBusy}
                  label={lang === 'hi' ? 'Google से दुकानदार लॉगिन' : 'Shopkeeper Google Login'}
                />
              </div>
            ) : (
              <Link
                to="/dashboard"
                className="btn-3d-accent px-6 py-3.5 rounded-xl font-bold text-sm text-center whitespace-nowrap"
              >
                {t('navDashboard')}
              </Link>
            )}
            <Link
              to="/register"
              className="btn-3d-accent px-6 py-3.5 rounded-xl font-bold text-sm text-center whitespace-nowrap"
            >
              {t('forShopkeepersBtn')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
