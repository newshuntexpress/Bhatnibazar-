import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, LocateFixed, AlertCircle, Store } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories, fetchNearbyShopsByGeohash } from '../lib/firestoreService';
import type { Category, Shop } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { ShopCard } from '../components/ShopCard';

const DISTANCES = [1, 3, 5, 10, 20];

export function NearbyShopsPage() {
  const { lang, t } = useLanguage();
  const [searchParams] = useSearchParams();

  usePageMeta(
    'Nearby Shops – Bhatni Bazar',
    'Use your live location to discover the nearest approved shops within 1 km, 3 km, 5 km, 10 km, or 20 km.'
  );

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [categoryId, setCategoryId] = useState('all');
  const [radiusKm, setRadiusKm] = useState(5);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [locating, setLocating] = useState(false);
  const [loadingShops, setLoadingShops] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  const requestLocation = useCallback(() => {
    setErrorMsg('');
    if (!navigator.geolocation) {
      setErrorMsg(t('locationUnsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setErrorMsg(t('locationDenied'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [t]);

  useEffect(() => {
    if (searchParams.get('auto') === '1' && !coords && !locating && !errorMsg) {
      requestLocation();
    }
  }, [searchParams, coords, locating, errorMsg, requestLocation]);

  useEffect(() => {
    if (!coords) return;
    let active = true;
    setLoadingShops(true);
    fetchNearbyShopsByGeohash(coords.lat, coords.lng, radiusKm, categoryId)
      .then((res) => {
        if (active) setShops(res);
      })
      .catch(() => {
        if (active) setShops([]);
      })
      .finally(() => {
        if (active) setLoadingShops(false);
      });
    return () => {
      active = false;
    };
  }, [coords, radiusKm, categoryId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019]">
            {t('nearbyShops')}
          </h1>
          <p className="mt-1.5 text-sm text-[#4F5F55]">
            {t('locationPrivacy')}
          </p>
        </div>

        <button
          type="button"
          onClick={requestLocation}
          disabled={locating}
          className="btn-3d-primary inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <LocateFixed className="w-4 h-4 text-[#FACC15]" />
          <span>{locating ? t('locating') : t('useLocationBtn')}</span>
        </button>
      </div>

      {/* Distance & Category Filters */}
      <div className="surface-3d rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-[#4B5B51] mr-1">{t('distanceWithin')}:</span>
          {DISTANCES.map((km) => (
            <button
              key={km}
              type="button"
              onClick={() => setRadiusKm(km)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold tabular-nums cursor-pointer ${
                radiusKm === km ? 'btn-3d-primary' : 'btn-3d-soft'
              }`}
            >
              {km} {lang === 'hi' ? 'कि.मी.' : 'KM'}
            </button>
          ))}
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="input-3d h-10 px-3 rounded-xl text-sm"
        >
          <option value="all">{t('allCategories')}</option>
          {categories.map((cat) => (
            <option key={cat.categoryId} value={cat.categoryId}>
              {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="mb-8 p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-[0_4px_0_#fde68a,0_10px_20px_-8px_rgba(180,83,9,0.2)] text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <Link
            to="/search"
            className="btn-3d-soft px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap"
          >
            {t('searchBtn')} ({t('pincode')})
          </Link>
        </div>
      )}

      {!coords ? (
        <div className="surface-3d rounded-3xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
            <MapPin className="w-6 h-6" />
          </div>
          <h2 className="font-display font-semibold text-lg text-[#142019]">
            {lang === 'hi'
              ? 'पास की दुकानें देखने के लिए लाइव लोकेशन चालू करें'
              : 'Share your current location to find nearby shops'}
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5B51] max-w-md mx-auto">
            {t('locationPrivacy')}
          </p>
          <button
            type="button"
            onClick={requestLocation}
            disabled={locating}
            className="btn-3d-fresh mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {locating ? t('locating') : t('useLocationBtn')}
          </button>
        </div>
      ) : loadingShops ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#F5F7F5] animate-pulse" />
          ))}
        </div>
      ) : shops.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shops.map((shop) => (
            <ShopCard key={shop.shopId} shop={shop} categories={categories} />
          ))}
        </div>
      ) : (
        <div className="surface-3d rounded-3xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
            <Store className="w-6 h-6" />
          </div>
          <p className="font-display font-semibold text-lg text-[#142019]">
            {lang === 'hi'
              ? `${radiusKm} कि.मी. के अंदर अभी कोई स्वीकृत दुकान नहीं मिली।`
              : `No approved shops found within ${radiusKm} km.`}
          </p>
          <p className="mt-1.5 text-sm text-[#4B5B51]">
            {lang === 'hi'
              ? 'दूरी सीमा बढ़ाकर देखें या पिन कोड से खोजें।'
              : 'Try expanding the distance radius or search by PIN code.'}
          </p>
        </div>
      )}
    </div>
  );
}
