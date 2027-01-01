import { Link } from 'react-router-dom';
import { MapPin, Phone, MessageCircle, Navigation, Store } from 'lucide-react';
import type { Category, Shop } from '../lib/types';
import { getCategoryImageFallback, getCategoryLabel } from '../lib/categories';
import { buildGoogleMapsDirectionsUrl, buildTelLink, buildWhatsAppLink, formatDistance } from '../lib/geo';
import { isShopCurrentlyOpen } from '../lib/validation';
import { useLanguage } from '../contexts/LanguageContext';
import { SmartImage } from './SmartImage';

interface ShopCardProps {
  shop: Shop;
  categories: Category[];
}

export function ShopCard({ shop, categories }: ShopCardProps) {
  const { lang, t } = useLanguage();
  const categoryName = getCategoryLabel(categories, shop.categoryId, lang);
  const open = isShopCurrentlyOpen(shop.isOpen, shop.openingTime, shop.closingTime);

  const waMessage =
    lang === 'hi'
      ? `नमस्ते ${shop.shopName}, मैंने भटनी बाजार पर आपकी दुकान देखी। मुझे जानकारी चाहिए।`
      : `Hello ${shop.shopName}, I found your shop on Bhatni Bazar and would like to enquire.`;

  const catMatch = categories.find((c) => c.categoryId.trim().toLowerCase() === shop.categoryId.trim().toLowerCase());
  const defaultCatImg = catMatch?.imageUrl || getCategoryImageFallback(shop.categoryId);
  const image = shop.bannerUrl || shop.photoUrls[0] || defaultCatImg;

  return (
    <article className="group card-3d rounded-2xl overflow-hidden flex flex-col">
      <Link to={`/shop/${shop.slug}`} className="block relative aspect-[16/10] bg-[#EDF2EE] overflow-hidden">
        {image ? (
          <SmartImage
            src={image}
            alt={shop.shopName}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            loadingFallback={
              <img
                src={getCategoryImageFallback(shop.categoryId)}
                alt={shop.shopName}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            }
            fallback={
              <img
                src={getCategoryImageFallback(shop.categoryId)}
                alt={shop.shopName}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            }
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F7F5] to-[#DCE6DE] text-[#14532D]/75">
            <span className="w-12 h-12 rounded-xl icon-3d flex items-center justify-center mb-1.5">
              <Store className="w-6 h-6" />
            </span>
            <span className="text-xs font-medium">{categoryName}</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white font-semibold drop-shadow-sm">
          <span>{open ? t('openNow') : t('closedNow')}</span>
          {typeof shop.distanceKm === 'number' && (
            <span className="tabular-nums">{formatDistance(shop.distanceKm, lang)}</span>
          )}
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="text-xs text-[#4B5B51] flex items-center gap-1.5 truncate">
          <span>{categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{shop.pincode}</span>
          {shop.isFeatured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#14532D] font-semibold">Featured</span>
            </>
          )}
        </div>

        <Link to={`/shop/${shop.slug}`} className="mt-1.5">
          <h3 className="font-display font-semibold text-base text-[#142019] group-hover:text-[#14532D] transition-colors truncate">
            {shop.shopName}
          </h3>
        </Link>

        <p className="mt-1 text-xs text-[#4B5B51] flex items-start gap-1.5 line-clamp-2 min-h-[2rem]">
          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#16A34A]" />
          <span>{shop.address}, {shop.village}</span>
        </p>

        <div className="mt-4 pt-3 border-t border-[#DCE5DE] grid grid-cols-3 gap-2">
          <a
            href={buildWhatsAppLink(shop.whatsapp, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d-fresh min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t('whatsapp')}</span>
          </a>
          <a
            href={buildTelLink(shop.phone)}
            className="btn-3d-soft min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>{t('call')}</span>
          </a>
          <a
            href={buildGoogleMapsDirectionsUrl(shop.latitude, shop.longitude, shop.shopName)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d-soft min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5 shrink-0" />
            <span>{t('directions')}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
