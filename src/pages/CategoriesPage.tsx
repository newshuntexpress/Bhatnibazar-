import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { CATEGORY_IMAGES, DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories } from '../lib/firestoreService';
import type { Category } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { CategoryIcon } from '../components/CategoryIcon';
import { SmartImage } from '../components/SmartImage';

export function CategoriesPage() {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);

  usePageMeta(
    'Shop Categories – Bhatni Bazar',
    'Explore all local shop categories in Bhatni including Grocery, Clothing, Mobile, Electronics, Medical, Hardware, Sweets, Bakery, and more.'
  );

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019] mb-2">
        {t('shopCategories')}
      </h1>
      <p className="text-sm text-[#4F5F55] mb-8">
        {lang === 'hi'
          ? 'अपनी आवश्यकता के अनुसार श्रेणी चुनें और स्वीकृत दुकानें देखें।'
          : 'Choose a category to browse approved local shops.'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const thumb = cat.imageUrl || CATEGORY_IMAGES[cat.categoryId];
          return (
            <Link
              key={cat.categoryId}
              to={`/shops?category=${cat.categoryId}`}
              className="group card-3d flex items-center gap-4 p-4 rounded-2xl"
            >
              {thumb ? (
                <SmartImage
                  src={thumb}
                  alt={cat.nameEnglish}
                  loading="lazy"
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#EEF3EF] border-2 border-white shadow-[0_3px_0_#bfd0d6,0_8px_16px_-6px_rgba(8,47,73,0.22)]"
                  fallback={
                    <div className="w-16 h-16 rounded-xl icon-3d text-[#14532D] flex items-center justify-center shrink-0">
                      <CategoryIcon name={cat.icon} className="w-7 h-7" />
                    </div>
                  }
                />
              ) : (
                <div className="w-16 h-16 rounded-xl icon-3d text-[#14532D] flex items-center justify-center shrink-0">
                  <CategoryIcon name={cat.icon} className="w-7 h-7" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="font-display font-semibold text-base text-[#142019] group-hover:text-[#14532D] truncate">
                  {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                </h2>
                <p className="text-xs text-[#4F5F55] truncate mt-0.5">
                  {lang === 'hi' ? cat.nameEnglish : cat.nameHindi}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
