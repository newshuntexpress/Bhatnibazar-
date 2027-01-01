import { Timestamp } from 'firebase/firestore';

export type StaffRole = 'admin' | 'manager' | 'branch_manager' | 'area_manager';
export type UserRole = 'shopkeeper' | StaffRole;
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'blocked';
export type Language = 'hi' | 'en';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StaffAssignment {
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
  assignedBranch: string;
  assignedArea: string;
  isActive: boolean;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Shop {
  shopId: string;
  shopkeeperId?: string;
  ownerUid: string;
  shopName: string;
  slug: string;
  categoryId: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  geohash: string;
  bannerUrl: string;
  photoUrls: string[];
  description: string;
  openingTime: string;
  closingTime: string;
  isOpen: boolean;
  approvalStatus: ApprovalStatus;
  isFeatured: boolean;
  featuredOrder: number;
  planType?: 'free_trial' | 'paid';
  planName?: string;
  validUntil?: Timestamp;
  lastPaymentId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  distanceKm?: number;
}

export interface ShopMetrics {
  shopId: string;
  ownerUid: string;
  views: number;
  updatedAt?: Timestamp;
}

export interface Product {
  productId: string;
  shopId: string;
  ownerUid: string;
  shopName: string;
  shopSlug: string;
  shopApprovalStatus: ApprovalStatus;
  productName: string;
  categoryId: string;
  imageUrl: string;
  price: number;
  discountedPrice: number;
  description: string;
  availability: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Category {
  categoryId: string;
  nameEnglish: string;
  nameHindi: string;
  icon: string;
  isActive: boolean;
  displayOrder: number;
  imageUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AdCategory {
  adCategoryId: string;
  nameEnglish: string;
  nameHindi: string;
  description: string;
  pricePerDay: number;
  isActive: boolean;
  displayOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Banner {
  bannerId: string;
  title: string;
  titleHindi: string;
  subtitle: string;
  imageUrl: string;
  targetUrl: string;
  adCategoryId?: string;
  ownerUid?: string;
  shopId?: string;
  shopName?: string;
  source?: 'admin' | 'shopkeeper';
  approvalStatus?: ApprovalStatus;
  isActive: boolean;
  displayOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DraftShopPayload {
  shopName: string;
  categoryId: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  description: string;
  openingTime: string;
  closingTime: string;
  bannerUrl: string;
  photoUrls: string[];
}
