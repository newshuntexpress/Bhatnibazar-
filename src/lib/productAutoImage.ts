export interface AutoImageOption {
  url: string;
  title: string;
  source: 'wikipedia' | 'openfoodfacts';
}

const HINDI_HINGLISH_MAP: Record<string, string> = {
  // Groceries & staples
  आलू: 'potato',
  aloo: 'potato',
  aaloo: 'potato',
  प्याज: 'onion',
  pyaz: 'onion',
  pyaaz: 'onion',
  टमाटर: 'tomato',
  tamatar: 'tomato',
  चावल: 'basmati rice',
  chawal: 'basmati rice',
  आटा: 'wheat flour',
  atta: 'wheat flour',
  gehu: 'wheat grain',
  गेहूं: 'wheat grain',
  चीनी: 'white sugar',
  cheeni: 'white sugar',
  chini: 'white sugar',
  नमक: 'table salt',
  namak: 'table salt',
  दाल: 'lentils dal',
  dal: 'lentils dal',
  तेल: 'cooking oil bottle',
  tel: 'cooking oil bottle',
  'सरसों तेल': 'mustard oil bottle',
  'sarson tel': 'mustard oil bottle',
  दूध: 'milk bottle',
  doodh: 'milk bottle',
  दही: 'yogurt curd',
  dahi: 'yogurt curd',
  पनीर: 'paneer cheese',
  paneer: 'paneer cheese',
  घी: 'ghee jar',
  ghee: 'ghee jar',
  मक्खन: 'butter',
  makkhan: 'butter',
  चाय: 'black tea cup',
  chai: 'black tea cup',
  कॉफी: 'coffee',
  मसाला: 'indian spices',
  masala: 'indian spices',
  हल्दी: 'turmeric powder',
  haldi: 'turmeric powder',
  मिर्च: 'chili pepper',
  mirch: 'chili pepper',
  बिस्कुट: 'biscuit cookies',
  मैगी: 'instant noodles',
  maggi: 'instant noodles',
  साबुन: 'soap bar',
  sabun: 'soap bar',
  शैंपू: 'shampoo bottle',
  // Fruits & vegetables
  सेब: 'red apple',
  seb: 'red apple',
  केला: 'banana',
  kela: 'banana',
  आम: 'mango fruit',
  aam: 'mango fruit',
  संतरा: 'orange fruit',
  santra: 'orange fruit',
  अंगूर: 'grapes',
  angoor: 'grapes',
  नींबू: 'lemon',
  nimbu: 'lemon',
  गोभी: 'cauliflower',
  gobhi: 'cauliflower',
  मटर: 'green peas',
  matar: 'green peas',
  // Sweets, snacks & bakery
  समोसा: 'samosa',
  samosa: 'samosa',
  जलेबी: 'jalebi',
  jalebi: 'jalebi',
  लड्डू: 'laddu sweet',
  laddu: 'laddu sweet',
  'गुलाब जामुन': 'gulab jamun',
  'gulab jamun': 'gulab jamun',
  रसगुल्ला: 'rasgulla',
  rasgulla: 'rasgulla',
  बर्फी: 'barfi indian sweet',
  barfi: 'barfi indian sweet',
  मिठाई: 'indian sweets mithai',
  mithai: 'indian sweets mithai',
  नमकीन: 'indian snack',
  namkeen: 'indian snack',
  केक: 'birthday cake',
  ब्रेड: 'bread loaf',
  पेस्ट्री: 'pastry cake',
  बर्गर: 'burger',
  पिज़्ज़ा: 'pizza',
  मोमोज: 'momos dumplings',
  momos: 'momos dumplings',
  चाउमीन: 'chow mein noodles',
  chowmein: 'chow mein noodles',
  // Clothing & footwear
  साड़ी: 'sari indian dress',
  saree: 'sari indian dress',
  कुर्ता: 'kurta shirt',
  kurta: 'kurta shirt',
  कुर्ती: 'kurti tunic',
  शर्ट: 'dress shirt',
  जींस: 'jeans denim',
  टीशर्ट: 't-shirt',
  कपड़े: 'indian clothing',
  चप्पल: 'sandals slippers',
  chappal: 'sandals slippers',
  जूता: 'sneakers shoes',
  जूते: 'shoes',
  juta: 'shoes',
  // Electronics, mobile & household
  मोबाइल: 'smartphone',
  फोन: 'smartphone',
  चार्जर: 'phone charger cable',
  ईयरफोन: 'earphones headphones',
  बल्ब: 'led light bulb',
  पंखा: 'ceiling fan',
  घड़ी: 'wristwatch',
  // Stationery & misc
  किताब: 'book',
  kitab: 'book',
  कॉपी: 'notebook',
  पेन: 'ballpoint pen',
  दवाई: 'medicine tablets',
  dawai: 'medicine tablets',
  सीमेंट: 'cement bag',
  पेंट: 'paint bucket',
  हथौड़ा: 'hammer tool',
  फूल: 'flower bouquet',
};

const resultCache = new Map<string, AutoImageOption[]>();

const DISALLOWED_TITLE_RE =
  /logo|flag|stamp|coat of arms|emblem|map|diagram|chart|icon|poster|banner|signature|gravestone|portrait|person|politician|actor|disambiguation/i;

const DISALLOWED_URL_RE =
  /\.(svg|pdf|webm|ogv|ogg|gif)(\?|$)|stamp_of|flag_of|coat_of_arms|commons-logo|mediawiki_logo|wikipedia[-_]logo|wikidata[-_]logo/i;

const VALID_EXT_RE = /\.(jpg|jpeg|png|webp)$/i;

function sanitizeImageUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.split('?')[0].trim();
  if (!clean.startsWith('https://')) return null;
  if (clean.length > 950) return null;
  if (DISALLOWED_URL_RE.test(clean)) return null;
  if (!VALID_EXT_RE.test(clean)) return null;
  return clean;
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function mapToEnglishHint(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  if (HINDI_HINGLISH_MAP[lower]) return HINDI_HINGLISH_MAP[lower];
  const tokens = lower.split(/\s+/);
  for (const token of tokens) {
    if (HINDI_HINGLISH_MAP[token]) return HINDI_HINGLISH_MAP[token];
  }
  return null;
}

interface WikiPage {
  title?: string;
  index?: number;
  thumbnail?: { source?: string; width?: number; height?: number };
}

async function queryWikipedia(
  lang: 'en' | 'hi',
  searchTerm: string,
  signal?: AbortSignal
): Promise<AutoImageOption[]> {
  const endpoint = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    searchTerm
  )}&gsrlimit=8&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json&origin=*`;

  const res = await fetch(endpoint, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
  const pages = Object.values(data.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  const items: AutoImageOption[] = [];
  for (const page of pages) {
    const title = page.title || '';
    if (DISALLOWED_TITLE_RE.test(title)) continue;
    const url = sanitizeImageUrl(page.thumbnail?.source);
    if (!url) continue;
    items.push({ url, title, source: 'wikipedia' });
    if (items.length >= 6) break;
  }
  return items;
}

async function queryOpenFoodFacts(
  searchTerm: string,
  signal?: AbortSignal
): Promise<AutoImageOption[]> {
  const endpoint = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    searchTerm
  )}&search_simple=1&action=process&json=1&page_size=6&fields=product_name,image_front_url`;

  const res = await fetch(endpoint, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    products?: Array<{ product_name?: string; image_front_url?: string }>;
  };

  const items: AutoImageOption[] = [];
  for (const prod of data.products || []) {
    const url = sanitizeImageUrl(prod.image_front_url);
    if (!url) continue;
    items.push({
      url,
      title: (prod.product_name || searchTerm).trim(),
      source: 'openfoodfacts',
    });
    if (items.length >= 4) break;
  }
  return items;
}

function dedupeOptions(list: AutoImageOption[]): AutoImageOption[] {
  const seen = new Set<string>();
  const out: AutoImageOption[] = [];
  for (const item of list) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
    if (out.length >= 5) break;
  }
  return out;
}

export async function findProductImages(
  productName: string,
  categoryId?: string,
  signal?: AbortSignal
): Promise<AutoImageOption[]> {
  const trimmed = productName.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `${trimmed.toLowerCase()}__${categoryId || ''}`;
  const cached = resultCache.get(cacheKey);
  if (cached) return cached;

  const isHindi = hasDevanagari(trimmed);
  const mappedEnglish = mapToEnglishHint(trimmed);
  const collected: AutoImageOption[] = [];

  try {
    if (isHindi) {
      const hiHits = await queryWikipedia('hi', trimmed, signal);
      collected.push(...hiHits);
      if (mappedEnglish && collected.length < 5) {
        const enHits = await queryWikipedia('en', mappedEnglish, signal);
        collected.push(...enHits);
      }
    } else {
      const primaryTerm = mappedEnglish || trimmed;
      const enHits = await queryWikipedia('en', primaryTerm, signal);
      collected.push(...enHits);
      if (collected.length < 3 && mappedEnglish && mappedEnglish !== trimmed) {
        const rawHits = await queryWikipedia('en', trimmed, signal);
        collected.push(...rawHits);
      }
    }

    // Fallback to packaged product photos for groceries, bakery, sweets, or low-hit results
    const foodLike =
      !categoryId ||
      ['grocery', 'bakery', 'sweets', 'restaurant', 'medical', 'other'].includes(categoryId);
    if (collected.length < 3 && foodLike) {
      const offTerm = mappedEnglish || trimmed;
      const offHits = await queryOpenFoodFacts(offTerm, signal).catch(() => []);
      collected.push(...offHits);
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return [];
    }
  }

  const finalList = dedupeOptions(collected);
  if (finalList.length > 0) {
    resultCache.set(cacheKey, finalList);
  }
  return finalList;
}
