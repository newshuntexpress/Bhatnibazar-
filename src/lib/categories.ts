import type { Category } from './types';

export const HERO_IMAGE = '/src/assets/images/hero_bhatni_bazar_1798609595217.jpg';

export const CATEGORY_IMAGES: Record<string, string> = {
  grocery: '/src/assets/images/category_grocery_1798609595397.jpg',
  clothing: '/src/assets/images/category_clothing_1798609595616.jpg',
  mobile: '/src/assets/images/category_mobile_1798609596259.jpg',
  electronics: '/src/assets/images/category_electronics_1798777936985.jpg',
  medical: '/src/assets/images/category_medical_1798777936165.jpg',
  hardware: '/src/assets/images/category_hardware_1798777936370.jpg',
  restaurant: '/src/assets/images/category_restaurant_1798777937521.jpg',
  'beauty-parlour': '/src/assets/images/category_beauty_parlour_1798777937576.jpg',
  furniture: '/src/assets/images/category_furniture_1798777938140.jpg',
  automobile: '/src/assets/images/category_automobile_1798777947860.jpg',
  stationery: '/src/assets/images/category_stationery_1798777948241.jpg',
  bakery: '/src/assets/images/category_bakery_1798777949433.jpg',
  sweets: '/src/assets/images/category_sweets_1798609595045.jpg',
  electrical: '/src/assets/images/category_electrical_1798777949996.jpg',
  other: '/src/assets/images/category_other_clean_1798777966247.jpg',
};

export function getCategoryImageFallback(categoryId?: string): string {
  if (!categoryId) return CATEGORY_IMAGES.other;
  const key = categoryId.trim().toLowerCase();
  return CATEGORY_IMAGES[key] || CATEGORY_IMAGES.other;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { categoryId: 'grocery', nameEnglish: 'Grocery', nameHindi: 'किराना स्टोर', icon: 'ShoppingBasket', isActive: true, displayOrder: 1 },
  { categoryId: 'clothing', nameEnglish: 'Clothing', nameHindi: 'कपड़े', icon: 'Shirt', isActive: true, displayOrder: 2 },
  { categoryId: 'mobile', nameEnglish: 'Mobile Shop', nameHindi: 'मोबाइल शॉप', icon: 'Smartphone', isActive: true, displayOrder: 3 },
  { categoryId: 'electronics', nameEnglish: 'Electronics', nameHindi: 'इलेक्ट्रॉनिक्स', icon: 'Tv', isActive: true, displayOrder: 4 },
  { categoryId: 'medical', nameEnglish: 'Medical Store', nameHindi: 'मेडिकल', icon: 'Cross', isActive: true, displayOrder: 5 },
  { categoryId: 'hardware', nameEnglish: 'Hardware', nameHindi: 'हार्डवेयर', icon: 'Wrench', isActive: true, displayOrder: 6 },
  { categoryId: 'restaurant', nameEnglish: 'Restaurant', nameHindi: 'रेस्टोरेंट', icon: 'Utensils', isActive: true, displayOrder: 7 },
  { categoryId: 'beauty-parlour', nameEnglish: 'Beauty Parlour', nameHindi: 'ब्यूटी पार्लर', icon: 'Sparkles', isActive: true, displayOrder: 8 },
  { categoryId: 'furniture', nameEnglish: 'Furniture', nameHindi: 'फर्नीचर', icon: 'Armchair', isActive: true, displayOrder: 9 },
  { categoryId: 'automobile', nameEnglish: 'Automobile', nameHindi: 'ऑटोमोबाइल', icon: 'Car', isActive: true, displayOrder: 10 },
  { categoryId: 'stationery', nameEnglish: 'Stationery', nameHindi: 'स्टेशनरी', icon: 'BookOpen', isActive: true, displayOrder: 11 },
  { categoryId: 'bakery', nameEnglish: 'Bakery', nameHindi: 'बेकरी', icon: 'CakeSlice', isActive: true, displayOrder: 12 },
  { categoryId: 'sweets', nameEnglish: 'Sweet Shop', nameHindi: 'मिठाई दुकान', icon: 'Candy', isActive: true, displayOrder: 13 },
  { categoryId: 'electrical', nameEnglish: 'Electrical Shop', nameHindi: 'इलेक्ट्रिकल', icon: 'Zap', isActive: true, displayOrder: 14 },
  { categoryId: 'other', nameEnglish: 'Other Shops', nameHindi: 'अन्य दुकानें', icon: 'Store', isActive: true, displayOrder: 15 },
];

export function getCategoryLabel(
  categories: Category[],
  categoryId: string,
  lang: 'hi' | 'en'
): string {
  const match =
    categories.find((c) => c.categoryId === categoryId) ||
    DEFAULT_CATEGORIES.find((c) => c.categoryId === categoryId);
  if (!match) return categoryId;
  return lang === 'hi' ? match.nameHindi : match.nameEnglish;
}

export function getNextDisplayOrder(items: Array<{ displayOrder?: number }>): number {
  const maxOrder = items.reduce((max, item) => {
    const val = Number(item.displayOrder);
    return Number.isFinite(val) && val > max ? val : max;
  }, 0);
  return Math.min(999, Math.max(1, Math.floor(maxOrder) + 1));
}
