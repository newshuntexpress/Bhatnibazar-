import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Navigation,
  Store,
  ArrowLeft,
  Package,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_CATEGORIES, getCategoryImageFallback, getCategoryLabel } from '../lib/categories';
import {
  fetchActiveCategories,
  fetchPublicProducts,
  fetchShopBanners,
  fetchShopBySlug,
  recordAuthenticatedShopView,
} from '../lib/firestoreService';
import type { Banner, Category, Product, Shop } from '../lib/types';
import {
  buildGoogleMapsDirectionsUrl,
  buildTelLink,
  buildWhatsAppLink,
  formatDistance,
  haversineDistanceKm,
} from '../lib/geo';
import { isShopCurrentlyOpen } from '../lib/validation';
import { useLocalBusinessSchema, usePageMeta } from '../lib/seo';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';

export function ShopProfilePage() {
  const { slug = '' } = useParams();
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [shopBanners, setShopBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [activePhoto, setActivePhoto] = useState<string>('');

  const categoryName = shop ? getCategoryLabel(categories, shop.categoryId, lang) : '';

  usePageMeta(
    shop ? `${shop.shopName} – Bhatni Bazar` : 'Shop Profile – Bhatni Bazar',
    shop
      ? `${shop.shopName} (${categoryName}) in ${shop.village}, ${shop.district} - ${shop.pincode}. Contact directly via WhatsApp, phone, or directions.`
      : 'View shop details and product catalogue on Bhatni Bazar.'
  );
  useLocalBusinessSchema(shop, categoryName);

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchShopBySlug(slug)
      .then(async (found) => {
        if (!active) return;
        setShop(found);
        if (found) {
          setActivePhoto(found.bannerUrl || found.photoUrls[0] || '');
          const [prods, bns] = await Promise.all([
            fetchPublicProducts({ shopId: found.shopId, pageLimit: 100 }).catch(() => [] as Product[]),
            fetchShopBanners(found.shopId).catch(() => [] as Banner[]),
          ]);
          if (active) {
            setProducts(prods);
            setShopBanners(bns);
            if (!found.bannerUrl && !found.photoUrls[0] && bns[0]?.imageUrl) {
              setActivePhoto(bns[0].imageUrl);
            }
          }
          if (user) {
            void recordAuthenticatedShopView(found.shopId);
          }
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                if (active) {
                  setDistanceKm(
                    haversineDistanceKm(
                      pos.coords.latitude,
                      pos.coords.longitude,
                      found.latitude,
                      found.longitude
                    )
                  );
                }
              },
              () => {
                // ignore if customer declined location
              },
              { maximumAge: 120000, timeout: 6000 }
            );
          }
        }
      })
      .catch(() => {
        if (active) setShop(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, user]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-72 rounded-3xl bg-[#F5F7F5] animate-pulse mb-6" />
        <div className="h-8 w-1/2 rounded bg-[#F5F7F5] animate-pulse mb-3" />
        <div className="h-4 w-2/3 rounded bg-[#F5F7F5] animate-pulse" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 my-16 surface-3d rounded-3xl p-10 text-center">
        <div className="w-14 h-14 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
          <Store className="w-7 h-7" />
        </div>
        <h1 className="font-display font-bold text-2xl text-[#142019]">
          {lang === 'hi' ? 'दुकान नहीं मिली' : 'Shop not found'}
        </h1>
        <p className="mt-2 text-sm text-[#4F5F55]">
          {lang === 'hi'
            ? 'यह दुकान अभी स्वीकृत नहीं है या हटा दी गई है।'
            : 'This shop is either awaiting admin approval or no longer listed.'}
        </p>
        <Link
          to="/shops"
          className="btn-3d-primary mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('navShops')}
        </Link>
      </div>
    );
  }

  const gallery = [shop.bannerUrl, ...shop.photoUrls].filter(Boolean);
  const open = isShopCurrentlyOpen(shop.isOpen, shop.openingTime, shop.closingTime);
  const waMsg =
    lang === 'hi'
      ? `नमस्ते ${shop.shopName}, मैंने भटनी बाजार पर आपकी दुकान देखी। मुझे आपके उत्पाद के बारे में जानकारी चाहिए।`
      : `Hello ${shop.shopName}, I found your shop on Bhatni Bazar and would like more information about your products.`;

  const catMatch = categories.find((c) => c.categoryId.trim().toLowerCase() === shop.categoryId.trim().toLowerCase());
  const defaultCatImg = catMatch?.imageUrl || getCategoryImageFallback(shop.categoryId);
  const heroPhoto = activePhoto || shop.bannerUrl || shopBanners[0]?.imageUrl || shop.photoUrls[0] || defaultCatImg;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <Link
        to="/shops"
        className="btn-3d-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('navShops')}
      </Link>

      {/* Banner & Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <div className="frame-3d rounded-3xl overflow-hidden bg-[#F5F7F5] aspect-[16/10]">
            <SmartImage
              src={heroPhoto}
              alt={shop.shopName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              loadingFallback={
                <img
                  src={getCategoryImageFallback(shop.categoryId)}
                  alt={shop.shopName}
                  className="w-full h-full object-cover"
                />
              }
              fallback={
                <img
                  src={getCategoryImageFallback(shop.categoryId)}
                  alt={shop.shopName}
                  className="w-full h-full object-cover"
                />
              }
            />
          </div>

          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActivePhoto(url)}
                  className={`w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 shadow-[0_3px_0_#bfd0d6] transition-transform hover:-translate-y-0.5 cursor-pointer ${
                    activePhoto === url ? 'border-[#0F4C5C] ring-2 ring-[#7DD3FC]' : 'border-white'
                  }`}
                >
                  <SmartImage
                    src={url}
                    alt={`${shop.shopName} ${idx + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Shop Info & Direct Contact */}
        <div className="lg:col-span-5 surface-3d rounded-3xl p-6 lg:sticky lg:top-20">
          <div className="flex items-center gap-2 text-xs text-[#4B5B51]">
            <span>{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className={open ? 'text-[#15803D] font-semibold' : 'text-red-700 font-semibold'}>
              {open ? t('openNow') : t('closedNow')}
            </span>
            {distanceKm !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDistance(distanceKm, lang)}</span>
              </>
            )}
          </div>

          <h1 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#142019]">
            {shop.shopName}
          </h1>

          {shop.description && (
            <p className="mt-3 text-sm text-[#4B5B51] leading-relaxed">
              {shop.description}
            </p>
          )}

          <dl className="mt-5 pt-5 border-t border-[#DCE5DE] space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <dd className="text-[#142019]">
                {shop.address}, {shop.village}, {shop.district}, {shop.state} —{' '}
                <span className="font-semibold tabular-nums">{shop.pincode}</span>
              </dd>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#16A34A] shrink-0" />
              <dd className="text-[#142019] tabular-nums">
                {shop.openingTime} – {shop.closingTime}
              </dd>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#16A34A] shrink-0" />
              <dd className="text-[#142019] tabular-nums">{shop.phone}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-3">
            <a
              href={buildWhatsAppLink(shop.whatsapp, waMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-fresh w-full min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('whatsapp')}</span>
            </a>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={buildTelLink(shop.phone)}
                className="btn-3d-soft min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>{t('call')}</span>
              </a>
              <a
                href={buildGoogleMapsDirectionsUrl(shop.latitude, shop.longitude, shop.shopName)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-soft min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>{t('directions')}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Shopkeeper Offer Banners */}
      {shopBanners.length > 0 && (
        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
          {shopBanners.map((b) => (
            <div
              key={b.bannerId}
              className="relative card-3d rounded-2xl overflow-hidden aspect-[16/7] bg-[#14532D]"
            >
              <SmartImage
                src={b.imageUrl}
                alt={lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                loading="lazy"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent p-5 flex flex-col justify-end text-white">
                <h2 className="font-display font-bold text-lg sm:text-xl leading-tight">
                  {lang === 'hi' && b.titleHindi ? b.titleHindi : b.title}
                </h2>
                {b.subtitle && <p className="text-xs sm:text-sm text-white/85 mt-1">{b.subtitle}</p>}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Product Catalogue */}
      <section className="mt-12 pt-10 border-t border-[#E2E8E3]">
        <h2 className="font-display font-bold text-2xl text-[#142019] mb-6">
          {t('productsCount')} ({products.length})
        </h2>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.productId}
                product={product}
                categories={categories}
                showShopLink={false}
                phone={shop.phone}
                whatsapp={shop.whatsapp}
              />
            ))}
          </div>
        ) : (
          <div className="surface-3d rounded-3xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
              <Package className="w-6 h-6" />
            </div>
            <p className="text-sm text-[#4F5F55]">{t('noProductsFound')}</p>
          </div>
        )}
      </section>
    </div>
  );
}
