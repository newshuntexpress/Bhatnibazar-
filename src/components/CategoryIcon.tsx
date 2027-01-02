import {
  ShoppingBasket,
  Shirt,
  Smartphone,
  Tv,
  Cross,
  Wrench,
  Utensils,
  Sparkles,
  Armchair,
  Car,
  BookOpen,
  CakeSlice,
  Candy,
  Zap,
  Store,
} from 'lucide-react';

const ICON_MAP = {
  ShoppingBasket,
  Shirt,
  Smartphone,
  Tv,
  Cross,
  Wrench,
  Utensils,
  Sparkles,
  Armchair,
  Car,
  BookOpen,
  CakeSlice,
  Candy,
  Zap,
  Store,
} as const;

export const CATEGORY_ICON_OPTIONS = Object.keys(ICON_MAP) as Array<keyof typeof ICON_MAP>;

export function CategoryIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] || Store;
  return <Icon className={className} />;
}
