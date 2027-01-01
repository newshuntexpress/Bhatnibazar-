import type { AdCategory, StaffRole, UserRole } from './types';

export const PRIMARY_ADMIN_EMAIL = 'newshuntexpress@gmail.com';

export const STAFF_ROLES: StaffRole[] = [
  'admin',
  'manager',
  'branch_manager',
  'area_manager',
];

export interface RoleMeta {
  id: StaffRole;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
  badgeClass: string;
}

export const ROLE_META: Record<StaffRole, RoleMeta> = {
  admin: {
    id: 'admin',
    labelEn: 'Admin',
    labelHi: 'एडमिन',
    descEn: 'Full access: manage team roles, shops, products, categories, ad categories, and banners.',
    descHi: 'पूर्ण अधिकार: टीम रोल, दुकानें, उत्पाद, श्रेणियाँ, विज्ञापन श्रेणियाँ और बैनर प्रबंधित करें।',
    badgeClass: 'bg-[#14532D] text-[#FACC15]',
  },
  manager: {
    id: 'manager',
    labelEn: 'Manager',
    labelHi: 'मैनेजर',
    descEn: 'Manage shops, products, categories, ad categories, and promotional banners.',
    descHi: 'दुकानें, उत्पाद, श्रेणियाँ, विज्ञापन श्रेणियाँ और बैनर प्रबंधित करें।',
    badgeClass: 'bg-emerald-700 text-white',
  },
  branch_manager: {
    id: 'branch_manager',
    labelEn: 'Branch Manager',
    labelHi: 'ब्रांच मैनेजर',
    descEn: 'Approve, reject, or block shops and monitor branch listings.',
    descHi: 'अपनी ब्रांच की दुकानों को अप्रूव, रिजेक्ट या ब्लॉक करें।',
    badgeClass: 'bg-sky-700 text-white',
  },
  area_manager: {
    id: 'area_manager',
    labelEn: 'Area Manager',
    labelHi: 'एरिया मैनेजर',
    descEn: 'Approve, reject, or block shops within the assigned PIN code or area.',
    descHi: 'निर्धारित पिन कोड / क्षेत्र की दुकानों का सत्यापन करें।',
    badgeClass: 'bg-amber-600 text-white',
  },
};

export function emailToStaffId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/_/g, '__')
    .replace(/@/g, '_at_')
    .replace(/\./g, '_d_');
}

export function isStaffRole(role: UserRole | null | undefined): role is StaffRole {
  return role === 'admin' || role === 'manager' || role === 'branch_manager' || role === 'area_manager';
}

export function getRoleLabel(role: StaffRole, lang: 'hi' | 'en'): string {
  return lang === 'hi' ? ROLE_META[role].labelHi : ROLE_META[role].labelEn;
}

export const DEFAULT_AD_CATEGORIES: AdCategory[] = [
  {
    adCategoryId: 'hero-banner',
    nameEnglish: 'Hero Banner Ad',
    nameHindi: 'होम पेज बैनर विज्ञापन',
    description: 'Full-width top promotional banner on the homepage.',
    pricePerDay: 299,
    isActive: true,
    displayOrder: 1,
  },
  {
    adCategoryId: 'featured-shop',
    nameEnglish: 'Featured Shop Spotlight',
    nameHindi: 'फीचर्ड दुकान प्रचार',
    description: 'Priority placement in Featured Shops section.',
    pricePerDay: 149,
    isActive: true,
    displayOrder: 2,
  },
  {
    adCategoryId: 'category-top',
    nameEnglish: 'Category Top Ad',
    nameHindi: 'श्रेणी टॉप विज्ञापन',
    description: 'Highlighted ad slot inside a selected shop category.',
    pricePerDay: 199,
    isActive: true,
    displayOrder: 3,
  },
  {
    adCategoryId: 'festival-offer',
    nameEnglish: 'Festival Offer Ad',
    nameHindi: 'त्योहार ऑफर विज्ञापन',
    description: 'Special seasonal and festival promotion slot.',
    pricePerDay: 249,
    isActive: true,
    displayOrder: 4,
  },
  {
    adCategoryId: 'flash-deal',
    nameEnglish: 'Flash Deal / Discount Ad',
    nameHindi: 'फ्लैश डील / छूट विज्ञापन',
    description: 'Short-term discount or clearance sale announcement.',
    pricePerDay: 99,
    isActive: true,
    displayOrder: 5,
  },
  {
    adCategoryId: 'local-event',
    nameEnglish: 'Local Event / Opening Ad',
    nameHindi: 'नई दुकान / स्थानीय कार्यक्रम विज्ञापन',
    description: 'Grand opening or local community event announcement.',
    pricePerDay: 179,
    isActive: true,
    displayOrder: 6,
  },
];
