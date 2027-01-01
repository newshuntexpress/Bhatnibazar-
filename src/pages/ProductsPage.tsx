import { useEffect, useMemo, useState } from 'react';
import { Search, Package } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories, fetchApprovedShops, fetchPublicProducts } from '../lib/firestoreService';
import type { Category, Product, Shop } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { ProductCard } from '../components/ProductCard';

export function ProductsPage() {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  usePageMeta(
    'Product Catalogue – Bhatni Bazar',
    'Browse available products from verified local shops in Bhatni.'
  );

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
    fetchApprovedShops({ pageLimit: 100 }).then(setShops).catch(() => setShops([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicProducts({ categoryId, pageLimit: 60 })
      .then((res) => {
        if (active) setProducts(res);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [products, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019] mb-6">
        {t('navProducts')}
      </h1>

      <div className="surface-3d rounded-2xl p-3 grid grid-cols-1 md:grid-cols-12 gap-3 mb-8">
        <div className="md:col-span-8 relative">
          <Search className="w-4 h-4 text-[#4B5B51] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('productSearchPlaceholder')}
            className="input-3d w-full h-11 pl-10 pr-3 rounded-xl text-sm"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="input-3d w-full h-11 px-3 rounded-xl text-sm"
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.categoryId} value={cat.categoryId}>
                {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#F5F7F5] animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {filtered.map((product) => {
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
      ) : (
        <div className="surface-3d rounded-3xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl icon-3d text-[#14532D] flex items-center justify-center mx-auto mb-3">
            <Package className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#4B5B51]">{t('noProductsFound')}</p>
        </div>
      )}
    </div>
  );
}
