import { useEffect } from 'react';
import type { Shop } from './types';

export function usePageMeta(title: string, description: string): void {
  useEffect(() => {
    document.title = title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
  }, [title, description]);
}

export function useLocalBusinessSchema(shop: Shop | null, categoryName: string): void {
  useEffect(() => {
    const id = 'bhatni-shop-jsonld';
    const existing = document.getElementById(id);
    if (existing) existing.remove();

    if (!shop) return;

    const script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: shop.shopName,
      description: shop.description || `${categoryName} in ${shop.village}, ${shop.district}`,
      telephone: shop.phone,
      image:
        [shop.bannerUrl, ...(shop.photoUrls || [])].find((u) => u && u.startsWith('https://')) ||
        undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: shop.address,
        addressLocality: shop.village,
        addressRegion: shop.state,
        postalCode: shop.pincode,
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: shop.latitude,
        longitude: shop.longitude,
      },
      openingHours: `${shop.openingTime}-${shop.closingTime}`,
      url: `${window.location.origin}/shop/${shop.slug}`,
    });
    document.head.appendChild(script);

    return () => {
      const node = document.getElementById(id);
      if (node) node.remove();
    };
  }, [shop, categoryName]);
}
