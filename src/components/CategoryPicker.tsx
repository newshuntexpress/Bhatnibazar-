import React from 'react';
import { Check } from 'lucide-react';
import { CATEGORY_IMAGES } from '../lib/categories';
import type { Category } from '../lib/types';
import { CategoryIcon } from './CategoryIcon';
import { SmartImage } from './SmartImage';

interface Props {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  lang: 'hi' | 'en';
}

export function CategoryPicker({ categories, value, onChange, lang }: Props) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-64 overflow-y-auto p-1.5 rounded-2xl bg-[#F5F9F6] border border-[#DCE5DE]">
        {categories.map((cat) => {
          const active = cat.categoryId === value;
          const thumb = cat.imageUrl || CATEGORY_IMAGES[cat.categoryId] || '';
          return (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => onChange(cat.categoryId)}
              aria-pressed={active}
              className={`relative flex items-center gap-2 p-1.5 rounded-xl text-left border-2 transition-all cursor-pointer ${
                active
                  ? 'border-[#14532D] bg-[#ECFDF3] shadow-[0_3px_0_#14532D]'
                  : 'border-[#DCE5DE] bg-white hover:border-[#16A34A]/60'
              }`}
            >
              <div className="w-7 h-7 rounded-md overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] shrink-0 flex items-center justify-center">
                {thumb ? (
                  <SmartImage
                    src={thumb}
                    alt={cat.nameEnglish}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    fallback={<CategoryIcon name={cat.icon} className="w-3.5 h-3.5 text-[#14532D]" />}
                  />
                ) : (
                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5 text-[#14532D]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#142019] leading-tight truncate">
                  {lang === 'hi' ? cat.nameHindi : cat.nameEnglish}
                </div>
                <div className="text-[10px] text-[#4B5B51] truncate">
                  {lang === 'hi' ? cat.nameEnglish : cat.nameHindi}
                </div>
              </div>
              {active && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-sm">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
