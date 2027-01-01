import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, X, Store } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories, fetchApprovedShops, fetchPublicProducts } from '../lib/firestoreService';
import type { Category, Product, Shop } from '../lib/types';
import { isValidPincode } from '../lib/validation';
import { usePageMeta } from '../lib/seo';
import { ShopCard } from '../components/ShopCard';
import { ProductCard } from '../components/ProductCard';

export function SearchResultsPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const pinParam = searchParams.get('pin') || '';
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || 'all';

  usePageMeta(
    pinParam ? `Shops in PIN ${pinParam} – Bhatni Bazar` : 'Search Shops & Products – Bhatni Bazar',
    'Search approved local shops and products in Bhatni by exact 6-digit PIN code or keyword.'
  );

  const [pinInput, setPinInput] = useState(pinParam);
  const [qInput, setQInput] = useState(queryParam);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPinInput(pinParam);
    setQInput(queryParam);
  }, [pinParam, queryParam]);

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const validExactPin = pinParam && isValidPincode(pinParam) ? pinParam : undefined;
    Promise.all([
      fetchApprovedShops({
        pincode: validExactPin,
        categoryId: categoryParam,
        pageLimit: 60,
      }).catch(() => [] as Shop[]),
      fetchPublicProducts({
        categoryId: categoryParam,
        pageLimit: 60,
      }).catch(() => [] as Product[]),
    ]).then(([sList, pList]) => {
      if (!active) return;
      setShops(sList);
      setProducts(pList);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [pinParam, categoryParam]);

  const matchedShops = useMemo(() => {
    const q = queryParam.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter(
      (s) =>
        s.shopName.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.village.toLowerCase().includes(q)
    );
  }, [shops, queryParam]);

  const matchedProducts = useMemo(() => {
    const allowedShopIds = new Set(shops.map((s) => s.shopId));
    const q = queryParam.trim().toLowerCase();
    return products.filter((p) => {
      if (pinParam && !allowedShopIds.has(p.shopId)) return false;
      if (!q) return true;
      return (
        p.productName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q)
      );
    });
  }, [products, shops, pinParam, queryParam]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 6);
    if (cleanPin) next.set('pin', cleanPin);
    if (qInput.trim()) next.set('q', qInput.trim());
    if (categoryParam !== 'all') next.set('category', categoryParam);
    setSearchParams(next);
  };

  const clearPin = () => {
    setPinInput('');
    const next = new URLSearchParams(searchParams);
    next.delete('pin');
    setSearchParams(next);
  };

  const setCategory = (cat: string) => {
    const next = new URLSearchParams(searchParams);
    if (cat === 'all') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019] mb-6">
        {pinParam ? `${t('exactPinResults')} ${pinParam}` : t('searchBtn')}
      </h1>

      <form
        onSubmit={submitSearch}
        className="surface-3d grid grid-cols-1 md:grid-cols-12 gap-3 mb-6 p-3 rounded-2xl"
      >
        <div className="md:col-span-3 relative">
          <MapPin className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder={t('pinPlaceholder')}
            className="input-3d w-full h-11 pl-9 pr-3 rounded-xl text-sm tabular-nums"
          />
        </div>
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-[#4F5F55] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder={t('productSearchPlaceholder')}
            className="input-3d w-full h-11 pl-9 pr-3 rounded-xl text-sm"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={categoryParam}
            onChange={(e) => setCategory(e.target.value)}
            className="input-3d w-full h-11 px-3 rounded-xl text-sm"
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {lang === 'hi' ? c.nameHindi : c.nameEnglish}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="btn-3d-accent md:col-span-2 h-11 rounded-xl text-sm font-bold cursor-pointer"
        >
          {t('searchBtn')}
        </button>
      </form>

      {pinParam && (
        <div className="mb-6 flex items-center gap-3 text-sm">
          <span className="text-[#4B5B51]">
            {lang === 'hi'
              ? `केवल पिन कोड ${pinParam} की स्वीकृत दुकानें दिखाई जा रही हैं।`
              : `Showing strictly approved shops in PIN code ${pinParam}.`}
          </span>
          <button
            type="button"
            onClick={clearPin}
            className="btn-3d-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            {t('clearPin')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#F5F7F5] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <section className="mb-12">
            <h2 className="font-display font-semibold text-xl text-[#142019] mb-4">
              {t('navShops')} ({matchedShops.length})
            </h2>
            {matchedShops.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {matchedShops.map((shop) => (
                  <ShopCard key={shop.shopId} shop={shop} categories={categories} />
                ))}
              </div>
            ) : (
              <div className="surface-3d rounded-3xl p-10 text-center">
                <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
                  <Store className="w-6 h-6" />
                </div>
                <p className="font-display font-semibold text-lg text-[#142019]">{t('noShopsFound')}</p>
                <p className="mt-1 text-sm text-[#4B5B51]">{t('noShopsCta')}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {pinParam && (
                    <button
                      type="button"
                      onClick={clearPin}
                      className="btn-3d-soft px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      {t('clearPin')}
                    </button>
                  )}
                  <Link
                    to="/register"
                    className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    {t('forShopkeepersBtn')}
                  </Link>
                </div>
              </div>
            )}
          </section>

          {matchedProducts.length > 0 && (
            <section>
              <h2 className="font-display font-semibold text-xl text-[#142019] mb-4">
                {t('navProducts')} ({matchedProducts.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {matchedProducts.map((product) => {
                  const ownerShop = shops.find((s) => s.shopId === product.shopId);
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
        </>
      )}
    </div>
  );
}
