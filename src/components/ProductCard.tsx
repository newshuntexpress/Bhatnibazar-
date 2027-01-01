import { Link } from 'react-router-dom';
import { MessageCircle, Package, Phone } from 'lucide-react';
import type { Category, Product } from '../lib/types';
import { getCategoryLabel } from '../lib/categories';
import { buildTelLink, buildWhatsAppLink } from '../lib/geo';
import { formatINR } from '../lib/validation';
import { useLanguage } from '../contexts/LanguageContext';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  categories: Category[];
  showShopLink?: boolean;
  phone?: string;
  whatsapp?: string;
}

export function ProductCard({
  product,
  categories,
  showShopLink = true,
  phone,
  whatsapp,
}: ProductCardProps) {
  const { lang, t } = useLanguage();
  const hasDiscount = product.discountedPrice > 0 && product.discountedPrice < product.price;
  const displayPrice = hasDiscount ? product.discountedPrice : product.price;
  const categoryName = getCategoryLabel(categories, product.categoryId, lang);

  const waTarget = (whatsapp || phone || '').trim();
  const callTarget = (phone || whatsapp || '').trim();
  const waMsg =
    lang === 'hi'
      ? `नमस्ते ${product.shopName}, मुझे भटनी बाजार पर आपका प्रोडक्ट "${product.productName}" (${formatINR(displayPrice)}) के बारे में जानकारी चाहिए।`
      : `Hello ${product.shopName}, I am interested in "${product.productName}" (${formatINR(displayPrice)}) listed on Bhatni Bazar.`;

  return (
    <article className="group card-3d rounded-2xl overflow-hidden flex flex-col">
      <Link to={`/shop/${product.shopSlug}`} className="block relative aspect-[4/3] bg-[#EDF2EE] overflow-hidden">
        {product.imageUrl ? (
          <SmartImage
            src={product.imageUrl}
            alt={product.productName}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            fallback={
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F7F5] to-[#DCE6DE] text-[#14532D]/65">
                <span className="w-11 h-11 rounded-xl icon-3d flex items-center justify-center mb-1.5">
                  <Package className="w-5 h-5" />
                </span>
                <span className="text-xs font-medium">{categoryName}</span>
              </div>
            }
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F7F5] to-[#DCE6DE] text-[#14532D]/65">
            <span className="w-11 h-11 rounded-xl icon-3d flex items-center justify-center mb-1.5">
              <Package className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium">{categoryName}</span>
          </div>
        )}
      </Link>

      <div className="p-3.5 flex flex-col flex-1">
        <div className="text-xs text-[#4B5B51] flex items-center gap-1.5 truncate">
          <span>{categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className={product.availability ? 'text-[#15803D] font-medium' : 'text-red-700 font-medium'}>
            {product.availability ? t('inStock') : t('outOfStock')}
          </span>
        </div>

        <h3 className="mt-1 font-display font-semibold text-sm sm:text-base text-[#142019] line-clamp-1">
          {product.productName}
        </h3>

        {showShopLink && (
          <Link
            to={`/shop/${product.shopSlug}`}
            className="mt-0.5 text-xs text-[#4B5B51] hover:text-[#14532D] truncate"
          >
            {product.shopName}
          </Link>
        )}

        <div className="mt-auto pt-3 flex items-baseline gap-2 tabular-nums">
          <span className="text-base font-bold text-[#14532D]">
            {formatINR(displayPrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-[#4B5B51] line-through">
              {formatINR(product.price)}
            </span>
          )}
        </div>

        {(waTarget || callTarget) && (
          <div className="mt-3 pt-2.5 border-t border-[#DCE5DE] grid grid-cols-2 gap-1.5">
            {waTarget && (
              <a
                href={buildWhatsAppLink(waTarget, waMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-fresh min-h-[36px] px-2 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('whatsapp')}</span>
              </a>
            )}
            {callTarget && (
              <a
                href={buildTelLink(callTarget)}
                className="btn-3d-soft min-h-[36px] px-2 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{t('call')}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
