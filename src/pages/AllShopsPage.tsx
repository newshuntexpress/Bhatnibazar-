import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Store, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories, fetchApprovedShops } from '../lib/firestoreService';
import type { Category, Shop } from '../lib/types';
import { isValidPincode } from '../lib/validation';
import { usePageMeta } from '../lib/seo';
import { ShopCard } from '../components/ShopCard';

export function AllShopsPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || 'all';
  const pinParam = searchParams.get('pin') || '';

  usePageMeta(
    'All Approved Shops – Bhatni Bazar',
    'Browse verified local shops in Bhatni and surrounding PIN codes across grocery, clothing, electronics, medical, sweets, and more.'
  );

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [pinInput, setPinInput] = useState(pinParam);

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const validPin = pinParam && isValidPincode(pinParam) ? pinParam : undefined;
    fetchApprovedShops({
      categoryId: selectedCategory,
      pincode: validPin,
      pageLimit: 60,
    })
      .then((res) => {
        if (active) setShops(res);
      })
      .catch(() => {
        if (active) setShops([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, pinParam]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter(
      (s) =>
        s.shopName.toLowerCase().includes(q) ||
        s.village.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [shops, queryText]);

  const updateFilter = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === 'all') next.delete(key);
    else next.set(key, val);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019]">
          {t('navShops')}
        </h1>
        <p className="mt-1.5 text-sm text-[#4F5F55]">
          {t('heroSubtitle')}
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-3d rounded-2xl p-3 grid grid-cols-1 md:grid-cols-12 gap-3 mb-8">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#4B5B51] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t('productSearchPlaceholder')}
            className="input-3d w-full h-11 pl-10 pr-3 rounded-xl text-sm"
          />
        </div>

        <div className="md:col-span-3 flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder={t('pincode')}
            className="input-3d w-full h-11 px-3 rounded-xl text-sm tabular-nums"
          />
          <button
            type="button"
            onClick={() => updateFilter('pin', pinInput)}
            className="btn-3d-primary h-11 px-4 rounded-xl text-sm font-semibold shrink-0 cursor-pointer"
          >
            {t('searchBtn')}
          </button>
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedCategory}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="input-3d w-full h-11 px-3 rounded-xl text-sm"
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.categoryId} value={cat.categoryId}>
                {lang === 'hi' ? `${cat.nameHindi} (${cat.nameEnglish})` : `${cat.nameEnglish} (${cat.nameHindi})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {pinParam && (
        <div className="mb-6 flex items-center gap-3 text-sm text-[#14532D]">
          <span>
            {t('exactPinResults')} <strong className="tabular-nums">{pinParam}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setPinInput('');
              updateFilter('pin', '');
            }}
            className="btn-3d-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            {t('clearPin')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#F5F7F5] animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((shop) => (
            <ShopCard key={shop.shopId} shop={shop} categories={categories} />
          ))}
        </div>
      ) : (
        <div className="surface-3d rounded-3xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
            <Store className="w-6 h-6" />
          </div>
          <p className="font-display font-semibold text-lg text-[#142019]">{t('noShopsFound')}</p>
          <p className="mt-1.5 text-sm text-[#4B5B51]">{t('noShopsCta')}</p>
          <Link
            to="/register"
            className="btn-3d-primary mt-5 inline-block px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            {t('forShopkeepersBtn')}
          </Link>
        </div>
      )}
    </div>
  );
}
