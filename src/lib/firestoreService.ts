import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAt,
  endAt,
  serverTimestamp,
  writeBatch,
  increment,
  getCountFromServer,
  Timestamp,
  type QueryConstraint,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  AdCategory,
  ApprovalStatus,
  Banner,
  Category,
  Product,
  Shop,
  ShopMetrics,
  StaffAssignment,
} from './types';
import { DEFAULT_CATEGORIES } from './categories';
import { DEFAULT_AD_CATEGORIES, emailToStaffId, PRIMARY_ADMIN_EMAIL } from './roles';
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  DEFAULT_TRIAL_DAYS,
  computeExtendedValidUntil,
  type PaymentSettings,
  type SubscriptionPayment,
  type SubscriptionPlan,
} from './subscription';
import {
  DEFAULT_CONTACT_SETTINGS,
  normalizeContactSettings,
  type ContactSettings,
} from './contactSettings';
import { generateShopkeeperId, getGeohashBounds, haversineDistanceKm } from './geo';

function isPermissionDeniedError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient');
}

async function runWithTokenRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (auth.currentUser && isPermissionDeniedError(error)) {
      await auth.currentUser.getIdToken(true).catch(() => {});
      return await fn();
    }
    throw error;
  }
}

// --- Categories ---
export async function fetchActiveCategories(): Promise<Category[]> {
  try {
    const q = query(
      collection(db, 'categories'),
      where('isActive', '==', true),
      orderBy('displayOrder', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_CATEGORIES;
    }
    return snap.docs.map((d) => d.data() as Category);
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('displayOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Category);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function seedDefaultCategoriesAdmin(): Promise<void> {
  try {
    const snapshots = await Promise.all(
      DEFAULT_CATEGORIES.map((cat) => getDoc(doc(db, 'categories', cat.categoryId)))
    );
    const batch = writeBatch(db);
    let added = 0;
    DEFAULT_CATEGORIES.forEach((cat, idx) => {
      if (snapshots[idx].exists()) return;
      const ref = doc(db, 'categories', cat.categoryId);
      batch.set(ref, {
        categoryId: cat.categoryId,
        nameEnglish: cat.nameEnglish,
        nameHindi: cat.nameHindi,
        icon: cat.icon,
        imageUrl: '',
        isActive: true,
        displayOrder: cat.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added += 1;
    });
    if (added > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function saveCategoryAdmin(
  cat: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  let exists = !isNew;
  try {
    await runWithTokenRetry(async () => {
      const ref = doc(db, 'categories', cat.categoryId);
      const snap = await getDoc(ref);
      exists = snap.exists();
      const imageUrl = (cat.imageUrl ?? '').trim().slice(0, 1000);
      const cleanOrder = Number.isFinite(cat.displayOrder)
        ? Math.min(999, Math.max(0, Math.round(cat.displayOrder)))
        : 16;
      const cleanIcon = (cat.icon || 'Store').trim().slice(0, 40) || 'Store';
      const cleanEn = cat.nameEnglish.trim().slice(0, 60);
      const cleanHi = cat.nameHindi.trim().slice(0, 60);
      if (!exists) {
        await setDoc(ref, {
          categoryId: cat.categoryId,
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          icon: cleanIcon,
          imageUrl,
          isActive: Boolean(cat.isActive),
          displayOrder: cleanOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          icon: cleanIcon,
          imageUrl,
          isActive: Boolean(cat.isActive),
          displayOrder: cleanOrder,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, `categories/${cat.categoryId}`);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// --- Ad Categories ---
export async function fetchActiveAdCategories(): Promise<AdCategory[]> {
  try {
    const q = query(
      collection(db, 'adCategories'),
      where('isActive', '==', true),
      orderBy('displayOrder', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_AD_CATEGORIES;
    return snap.docs.map((d) => d.data() as AdCategory);
  } catch {
    return DEFAULT_AD_CATEGORIES;
  }
}

export async function fetchAllAdCategoriesAdmin(): Promise<AdCategory[]> {
  try {
    const q = query(collection(db, 'adCategories'), orderBy('displayOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdCategory);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adCategories');
  }
}

export async function seedDefaultAdCategoriesAdmin(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const ac of DEFAULT_AD_CATEGORIES) {
      const ref = doc(db, 'adCategories', ac.adCategoryId);
      batch.set(ref, {
        adCategoryId: ac.adCategoryId,
        nameEnglish: ac.nameEnglish,
        nameHindi: ac.nameHindi,
        description: ac.description,
        pricePerDay: ac.pricePerDay,
        isActive: ac.isActive,
        displayOrder: ac.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adCategories');
  }
}

export async function saveAdCategoryAdmin(
  adCat: Omit<AdCategory, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  let exists = !isNew;
  try {
    await runWithTokenRetry(async () => {
      const ref = doc(db, 'adCategories', adCat.adCategoryId);
      const snap = await getDoc(ref);
      exists = snap.exists();
      const cleanOrder = Number.isFinite(adCat.displayOrder)
        ? Math.min(999, Math.max(0, Math.round(adCat.displayOrder)))
        : 1;
      const cleanPrice = Number.isFinite(adCat.pricePerDay)
        ? Math.min(1000000, Math.max(0, adCat.pricePerDay))
        : 0;
      const cleanEn = adCat.nameEnglish.trim().slice(0, 60);
      const cleanHi = adCat.nameHindi.trim().slice(0, 60);
      const cleanDesc = (adCat.description || '').trim().slice(0, 240);
      if (!exists) {
        await setDoc(ref, {
          adCategoryId: adCat.adCategoryId,
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          description: cleanDesc,
          pricePerDay: cleanPrice,
          isActive: Boolean(adCat.isActive),
          displayOrder: cleanOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          description: cleanDesc,
          pricePerDay: cleanPrice,
          isActive: Boolean(adCat.isActive),
          displayOrder: cleanOrder,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(
      error,
      exists ? OperationType.UPDATE : OperationType.CREATE,
      `adCategories/${adCat.adCategoryId}`
    );
  }
}

export async function deleteAdCategoryAdmin(adCategoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'adCategories', adCategoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adCategories/${adCategoryId}`);
  }
}

// --- Staff Roles (Admin / Manager / Branch Manager / Area Manager) ---
export async function fetchAllStaffRolesAdmin(): Promise<StaffAssignment[]> {
  try {
    const q = query(collection(db, 'staffRoles'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StaffAssignment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staffRoles');
  }
}

export async function saveStaffRoleAdmin(
  input: Omit<StaffAssignment, 'staffId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (normalizedEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Primary admin (newshuntexpress@gmail.com) is protected and cannot be modified.');
  }
  const staffId = emailToStaffId(normalizedEmail);
  try {
    const ref = doc(db, 'staffRoles', staffId);
    if (isNew) {
      await setDoc(ref, {
        staffId,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        phone: input.phone.trim(),
        role: input.role,
        assignedBranch: input.assignedBranch.trim(),
        assignedArea: input.assignedArea.trim(),
        isActive: input.isActive,
        createdByUid: input.createdByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        role: input.role,
        assignedBranch: input.assignedBranch.trim(),
        assignedArea: input.assignedArea.trim(),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `staffRoles/${staffId}`
    );
  }
}

export async function deleteStaffRoleAdmin(staffId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staffRoles', staffId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staffRoles/${staffId}`);
  }
}

// --- Banners ---
export async function fetchActiveBanners(): Promise<Banner[]> {
  try {
    const q = query(
      collection(db, 'banners'),
      where('isActive', '==', true),
      orderBy('displayOrder', 'asc'),
      limit(12)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Banner)
      .filter((b) => !b.approvalStatus || b.approvalStatus === 'approved');
  } catch {
    return [];
  }
}

export async function fetchShopBanners(shopId: string): Promise<Banner[]> {
  try {
    const q = query(
      collection(db, 'banners'),
      where('isActive', '==', true),
      where('shopId', '==', shopId),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Banner)
      .filter((b) => !b.approvalStatus || b.approvalStatus === 'approved')
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  } catch {
    return [];
  }
}

export async function fetchMyBanners(ownerUid: string): Promise<Banner[]> {
  try {
    const q = query(
      collection(db, 'banners'),
      where('ownerUid', '==', ownerUid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Banner)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'banners');
  }
}

export async function fetchAllBannersAdmin(): Promise<Banner[]> {
  try {
    const q = query(collection(db, 'banners'), orderBy('displayOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Banner);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'banners');
  }
}

export async function saveBannerAdmin(
  banner: Omit<Banner, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const ref = doc(db, 'banners', banner.bannerId);
    const payload = {
      bannerId: banner.bannerId,
      title: banner.title,
      titleHindi: banner.titleHindi,
      subtitle: banner.subtitle,
      imageUrl: banner.imageUrl,
      targetUrl: banner.targetUrl,
      adCategoryId: banner.adCategoryId || '',
      source: banner.source || 'admin',
      approvalStatus: banner.approvalStatus || 'approved',
      isActive: banner.isActive,
      displayOrder: banner.displayOrder,
      ...(banner.ownerUid ? { ownerUid: banner.ownerUid } : {}),
      ...(banner.shopId ? { shopId: banner.shopId } : {}),
      ...(banner.shopName ? { shopName: banner.shopName } : {}),
    };
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `banners/${banner.bannerId}`);
  }
}

export async function moderateBannerAdmin(
  banner: Banner,
  approvalStatus: ApprovalStatus,
  isActive: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'banners', banner.bannerId), {
      approvalStatus,
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `banners/${banner.bannerId}`);
  }
}

export async function saveShopkeeperBanner(
  banner: {
    bannerId: string;
    title: string;
    titleHindi: string;
    subtitle: string;
    imageUrl: string;
    targetUrl: string;
    ownerUid: string;
    shopId: string;
    shopName: string;
    approvalStatus: 'approved' | 'pending';
    isActive: boolean;
    displayOrder: number;
  },
  isNew: boolean
): Promise<void> {
  try {
    const ref = doc(db, 'banners', banner.bannerId);
    const safeTitle = banner.title.trim().slice(0, 100);
    const safeTitleHi = banner.titleHindi.trim().slice(0, 120);
    const safeSub = banner.subtitle.trim().slice(0, 200);
    const safeShopName = banner.shopName.trim().slice(0, 100);
    if (isNew) {
      await setDoc(ref, {
        bannerId: banner.bannerId,
        title: safeTitle,
        titleHindi: safeTitleHi,
        subtitle: safeSub,
        imageUrl: banner.imageUrl.trim(),
        targetUrl: banner.targetUrl.trim(),
        adCategoryId: '',
        ownerUid: banner.ownerUid,
        shopId: banner.shopId,
        shopName: safeShopName,
        source: 'shopkeeper',
        approvalStatus: banner.approvalStatus,
        isActive: banner.approvalStatus === 'approved' ? banner.isActive : false,
        displayOrder: banner.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await runWithTokenRetry(() =>
        updateDoc(ref, {
          title: safeTitle,
          titleHindi: safeTitleHi,
          subtitle: safeSub,
          imageUrl: banner.imageUrl.trim(),
          shopName: safeShopName,
          isActive: banner.approvalStatus === 'approved' ? banner.isActive : false,
          displayOrder: banner.displayOrder,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `banners/${banner.bannerId}`);
  }
}

export async function deleteBannerAdmin(bannerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${bannerId}`);
  }
}

// --- Public Shops Queries ---
export async function fetchApprovedShops(options?: {
  pincode?: string;
  categoryId?: string;
  featuredOnly?: boolean;
  pageLimit?: number;
}): Promise<Shop[]> {
  const path = 'shops';
  try {
    const constraints: QueryConstraint[] = [where('approvalStatus', '==', 'approved')];
    if (options?.pincode) {
      constraints.push(where('pincode', '==', options.pincode.trim()));
    }
    if (options?.categoryId && options.categoryId !== 'all') {
      constraints.push(where('categoryId', '==', options.categoryId));
    }
    if (options?.featuredOnly) {
      constraints.push(where('isFeatured', '==', true));
      constraints.push(orderBy('featuredOrder', 'asc'));
    } else {
      constraints.push(orderBy('createdAt', 'desc'));
    }
    constraints.push(limit(options?.pageLimit ?? 24));

    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Shop);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchNearbyShopsByGeohash(
  lat: number,
  lng: number,
  radiusKm: number,
  categoryId?: string
): Promise<Shop[]> {
  const path = 'shops';
  try {
    const bounds = getGeohashBounds(lat, lng, radiusKm);
    const snapshots = await Promise.all(
      bounds.map(([start, end]) => {
        const q = query(
          collection(db, path),
          where('approvalStatus', '==', 'approved'),
          orderBy('geohash'),
          startAt(start),
          endAt(end),
          limit(40)
        );
        return getDocs(q);
      })
    );

    const seen = new Map<string, Shop>();
    for (const snap of snapshots) {
      for (const d of snap.docs) {
        const shop = d.data() as Shop;
        if (seen.has(shop.shopId)) continue;
        if (categoryId && categoryId !== 'all' && shop.categoryId !== categoryId) continue;
        const dist = haversineDistanceKm(lat, lng, shop.latitude, shop.longitude);
        if (dist <= radiusKm) {
          seen.set(shop.shopId, { ...shop, distanceKm: dist });
        }
      }
    }

    return Array.from(seen.values()).sort(
      (a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchShopBySlug(slug: string): Promise<Shop | null> {
  const path = 'shops';
  try {
    const q = query(
      collection(db, path),
      where('slug', '==', slug),
      where('approvalStatus', '==', 'approved'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as Shop;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}?slug=${slug}`);
  }
}

export async function fetchShopById(shopId: string): Promise<Shop | null> {
  try {
    const snap = await getDoc(doc(db, 'shops', shopId));
    if (!snap.exists()) return null;
    return snap.data() as Shop;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `shops/${shopId}`);
  }
}

// --- Shopkeeper Operations ---
export async function fetchMyShops(ownerUid: string): Promise<Shop[]> {
  try {
    const q = query(
      collection(db, 'shops'),
      where('ownerUid', '==', ownerUid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Shop);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shops');
  }
}

export async function createShopRecord(
  shop: Omit<Shop, 'createdAt' | 'updatedAt' | 'distanceKm'>
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shop.shopId), {
      shopId: shop.shopId,
      shopkeeperId: shop.shopkeeperId || generateShopkeeperId(),
      ownerUid: shop.ownerUid,
      shopName: shop.shopName,
      slug: shop.slug,
      categoryId: shop.categoryId,
      ownerName: shop.ownerName,
      phone: shop.phone,
      whatsapp: shop.whatsapp,
      email: shop.email,
      address: shop.address,
      village: shop.village,
      district: shop.district,
      state: shop.state,
      pincode: shop.pincode,
      latitude: shop.latitude,
      longitude: shop.longitude,
      geohash: shop.geohash,
      bannerUrl: shop.bannerUrl,
      photoUrls: shop.photoUrls,
      description: shop.description,
      openingTime: shop.openingTime,
      closingTime: shop.closingTime,
      isOpen: shop.isOpen,
      approvalStatus: 'pending',
      isFeatured: false,
      featuredOrder: 0,
      planType: 'free_trial',
      planName: '3-Month Free Trial',
      validUntil: Timestamp.fromMillis(Date.now() + DEFAULT_TRIAL_DAYS * 24 * 60 * 60 * 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    // Initialize isolated metrics document
    await setDoc(doc(db, 'shopMetrics', shop.shopId), {
      shopId: shop.shopId,
      ownerUid: shop.ownerUid,
      views: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shop.shopId}`);
  }
}

export async function updateShopProfile(
  shopId: string,
  updates: Partial<
    Pick<
      Shop,
      | 'shopName'
      | 'slug'
      | 'categoryId'
      | 'ownerName'
      | 'phone'
      | 'whatsapp'
      | 'email'
      | 'address'
      | 'village'
      | 'district'
      | 'state'
      | 'pincode'
      | 'latitude'
      | 'longitude'
      | 'geohash'
      | 'bannerUrl'
      | 'photoUrls'
      | 'description'
      | 'openingTime'
      | 'closingTime'
      | 'isOpen'
    >
  >
): Promise<void> {
  try {
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined)
    );
    await runWithTokenRetry(() =>
      updateDoc(doc(db, 'shops', shopId), {
        ...cleanUpdates,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function fetchShopMetrics(shopId: string): Promise<number> {
  try {
    const snap = await getDoc(doc(db, 'shopMetrics', shopId));
    if (!snap.exists()) return 0;
    return (snap.data() as ShopMetrics).views || 0;
  } catch {
    return 0;
  }
}

export async function recordAuthenticatedShopView(shopId: string): Promise<void> {
  const key = `bb_viewed_${shopId}`;
  if (sessionStorage.getItem(key)) return;
  try {
    await updateDoc(doc(db, 'shopMetrics', shopId), {
      views: increment(1),
      updatedAt: serverTimestamp(),
    });
    sessionStorage.setItem(key, '1');
  } catch {
    // Silent: never break public shop page if metrics doc doesn't exist yet
  }
}

// --- Products ---
export async function fetchPublicProducts(options?: {
  shopId?: string;
  categoryId?: string;
  pageLimit?: number;
}): Promise<Product[]> {
  try {
    const constraints: QueryConstraint[] = [
      where('shopApprovalStatus', '==', 'approved'),
      where('availability', '==', true),
    ];
    if (options?.shopId) {
      constraints.push(where('shopId', '==', options.shopId));
    }
    if (options?.categoryId && options.categoryId !== 'all') {
      constraints.push(where('categoryId', '==', options.categoryId));
    }
    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(limit(options?.pageLimit ?? 24));
    const snap = await getDocs(query(collection(db, 'products'), ...constraints));
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchMyProducts(ownerUid: string): Promise<Product[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('ownerUid', '==', ownerUid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    return snap.data() as Product;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${productId}`);
  }
}

export async function createProductRecord(
  product: Omit<Product, 'createdAt' | 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'products', product.productId), {
      ...product,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${product.productId}`);
  }
}

export async function updateProductRecord(
  productId: string,
  updates: Partial<
    Pick<
      Product,
      | 'productName'
      | 'categoryId'
      | 'imageUrl'
      | 'price'
      | 'discountedPrice'
      | 'description'
      | 'availability'
      | 'shopName'
      | 'shopSlug'
    >
  >
): Promise<void> {
  try {
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined)
    );
    await runWithTokenRetry(() =>
      updateDoc(doc(db, 'products', productId), {
        ...cleanUpdates,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProductRecord(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// --- Admin Operations ---
export async function fetchAdminStats(includeStaffCount = false): Promise<{
  totalShops: number;
  approvedShops: number;
  pendingShops: number;
  rejectedShops: number;
  totalProducts: number;
  totalCategories: number;
  totalAdCategories: number;
  totalStaff: number;
}> {
  try {
    const shopsRef = collection(db, 'shops');
    const [totalS, approvedS, pendingS, rejectedS, totalP, totalC, totalAC, totalStaff] =
      await Promise.all([
        getCountFromServer(shopsRef),
        getCountFromServer(query(shopsRef, where('approvalStatus', '==', 'approved'))),
        getCountFromServer(query(shopsRef, where('approvalStatus', '==', 'pending'))),
        getCountFromServer(query(shopsRef, where('approvalStatus', '==', 'rejected'))),
        getCountFromServer(collection(db, 'products')),
        getCountFromServer(collection(db, 'categories')),
        getCountFromServer(collection(db, 'adCategories')).catch(() => ({ data: () => ({ count: 0 }) })),
        includeStaffCount
          ? getCountFromServer(collection(db, 'staffRoles')).catch(() => ({ data: () => ({ count: 0 }) }))
          : Promise.resolve({ data: () => ({ count: 0 }) }),
      ]);
    return {
      totalShops: totalS.data().count,
      approvedShops: approvedS.data().count,
      pendingShops: pendingS.data().count,
      rejectedShops: rejectedS.data().count,
      totalProducts: totalP.data().count,
      totalCategories: totalC.data().count,
      totalAdCategories: totalAC.data().count,
      totalStaff: totalStaff.data().count,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'admin/stats');
  }
}

export async function fetchAllShopsAdmin(): Promise<Shop[]> {
  try {
    const q = query(collection(db, 'shops'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Shop);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shops');
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function updateShopApprovalAdmin(
  shopId: string,
  approvalStatus: ApprovalStatus
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'shops', shopId), {
      approvalStatus,
      updatedAt: serverTimestamp(),
    });

    // Keep denormalized shopApprovalStatus synchronized on the shop's products
    const prodsSnap = await getDocs(
      query(collection(db, 'products'), where('shopId', '==', shopId), limit(450))
    );
    prodsSnap.docs.forEach((pDoc) => {
      if ((pDoc.data() as Product).shopApprovalStatus !== approvalStatus) {
        batch.update(pDoc.ref, {
          shopApprovalStatus: approvalStatus,
          updatedAt: serverTimestamp(),
        });
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function updateShopFeaturedAdmin(
  shopId: string,
  isFeatured: boolean,
  featuredOrder: number
): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId), {
      isFeatured,
      featuredOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function deleteShopAdmin(shopId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const prodsSnap = await getDocs(
      query(collection(db, 'products'), where('shopId', '==', shopId), limit(450))
    );
    prodsSnap.docs.forEach((pDoc) => batch.delete(pDoc.ref));
    batch.delete(doc(db, 'shops', shopId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}`);
  }
}

// --- Subscription Plans, Payment Settings & Renewal Payments ---
export async function fetchActiveSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  try {
    const q = query(
      collection(db, 'subscriptionPlans'),
      where('isActive', '==', true),
      orderBy('displayOrder', 'asc'),
      limit(20)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SUBSCRIPTION_PLANS;
    return snap.docs.map((d) => d.data() as SubscriptionPlan);
  } catch {
    return DEFAULT_SUBSCRIPTION_PLANS;
  }
}

export async function fetchAllSubscriptionPlansAdmin(): Promise<SubscriptionPlan[]> {
  try {
    const q = query(collection(db, 'subscriptionPlans'), orderBy('displayOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubscriptionPlan);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscriptionPlans');
  }
}

export async function seedDefaultSubscriptionPlansAdmin(): Promise<number> {
  try {
    const snapshots = await Promise.all(
      DEFAULT_SUBSCRIPTION_PLANS.map((plan) =>
        getDoc(doc(db, 'subscriptionPlans', plan.planId))
      )
    );
    const batch = writeBatch(db);
    let added = 0;
    DEFAULT_SUBSCRIPTION_PLANS.forEach((plan, idx) => {
      if (snapshots[idx].exists()) return;
      const ref = doc(db, 'subscriptionPlans', plan.planId);
      batch.set(ref, {
        planId: plan.planId,
        nameEnglish: plan.nameEnglish,
        nameHindi: plan.nameHindi,
        durationDays: plan.durationDays,
        priceInr: plan.priceInr,
        description: plan.description,
        isActive: plan.isActive,
        displayOrder: plan.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added += 1;
    });
    if (added > 0) {
      await batch.commit();
    }
    return added;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'subscriptionPlans');
  }
}

export async function saveSubscriptionPlanAdmin(
  plan: Omit<SubscriptionPlan, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  let exists = !isNew;
  try {
    const ref = doc(db, 'subscriptionPlans', plan.planId);
    const snap = await getDoc(ref);
    exists = snap.exists();
    if (!exists) {
      await setDoc(ref, {
        planId: plan.planId,
        nameEnglish: plan.nameEnglish,
        nameHindi: plan.nameHindi,
        durationDays: plan.durationDays,
        priceInr: plan.priceInr,
        description: plan.description,
        isActive: plan.isActive,
        displayOrder: plan.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        nameEnglish: plan.nameEnglish,
        nameHindi: plan.nameHindi,
        durationDays: plan.durationDays,
        priceInr: plan.priceInr,
        description: plan.description,
        isActive: plan.isActive,
        displayOrder: plan.displayOrder,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      exists ? OperationType.UPDATE : OperationType.CREATE,
      `subscriptionPlans/${plan.planId}`
    );
  }
}

export async function deleteSubscriptionPlanAdmin(planId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subscriptionPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subscriptionPlans/${planId}`);
  }
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'payment'));
    if (!snap.exists()) return DEFAULT_PAYMENT_SETTINGS;
    return snap.data() as PaymentSettings;
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export async function savePaymentSettingsAdmin(
  settings: Omit<PaymentSettings, 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'appSettings', 'payment'), {
      settingId: 'payment',
      upiId: settings.upiId.trim(),
      merchantName: settings.merchantName.trim(),
      adminWhatsapp: settings.adminWhatsapp.trim(),
      trialDays: Math.min(365, Math.max(7, Math.round(settings.trialDays || DEFAULT_TRIAL_DAYS))),
      freePlanEnabled: Boolean(settings.freePlanEnabled),
      freePlanLabel: (settings.freePlanLabel || 'Free Plan — Continue Free').trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appSettings/payment');
  }
}

export async function fetchContactSettings(): Promise<ContactSettings> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'contact'));
    if (!snap.exists()) return DEFAULT_CONTACT_SETTINGS;
    return normalizeContactSettings(snap.data() as Partial<ContactSettings>);
  } catch {
    return DEFAULT_CONTACT_SETTINGS;
  }
}

export async function saveContactSettingsAdmin(
  settings: Omit<ContactSettings, 'settingId' | 'updatedAt'>
): Promise<void> {
  try {
    await runWithTokenRetry(() =>
      setDoc(doc(db, 'appSettings', 'contact'), {
        settingId: 'contact',
        supportEmail: settings.supportEmail.trim().slice(0, 120),
        adminEmail: settings.adminEmail.trim().slice(0, 120),
        phone: settings.phone.trim().slice(0, 20),
        whatsapp: settings.whatsapp.trim().slice(0, 20),
        addressEnglish: settings.addressEnglish.trim().slice(0, 240),
        addressHindi: settings.addressHindi.trim().slice(0, 240),
        hoursEnglish: settings.hoursEnglish.trim().slice(0, 160),
        hoursHindi: settings.hoursHindi.trim().slice(0, 160),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appSettings/contact');
  }
}

export async function extendShopFreePlanAdmin(
  shop: Shop,
  durationDays = 90,
  planName = 'Free Plan (Extended)'
): Promise<Date> {
  const newValidUntil = computeExtendedValidUntil(shop.validUntil, durationDays);
  const validUntilTs = Timestamp.fromDate(newValidUntil);
  try {
    await updateDoc(doc(db, 'shops', shop.shopId), {
      planType: 'free_trial',
      planName: planName.slice(0, 80),
      validUntil: validUntilTs,
      updatedAt: serverTimestamp(),
    });
    return newValidUntil;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shop.shopId}`);
  }
}

export async function submitSubscriptionPayment(
  payload: Omit<SubscriptionPayment, 'status' | 'adminNote' | 'activatedValidUntil' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'subscriptionPayments', payload.paymentId), {
      ...payload,
      status: 'pending',
      adminNote: '',
      activatedValidUntil: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `subscriptionPayments/${payload.paymentId}`);
  }
}

export async function fetchMySubscriptionPayments(ownerUid: string): Promise<SubscriptionPayment[]> {
  try {
    const q = query(
      collection(db, 'subscriptionPayments'),
      where('ownerUid', '==', ownerUid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubscriptionPayment);
  } catch {
    return [];
  }
}

export async function fetchAllSubscriptionPaymentsAdmin(): Promise<SubscriptionPayment[]> {
  try {
    const q = query(collection(db, 'subscriptionPayments'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubscriptionPayment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscriptionPayments');
  }
}

export async function verifyAndActivatePaymentAdmin(
  payment: SubscriptionPayment,
  shop: Shop,
  adminNote = ''
): Promise<Date> {
  const newValidUntil = computeExtendedValidUntil(shop.validUntil, payment.durationDays);
  const validUntilTs = Timestamp.fromDate(newValidUntil);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'subscriptionPayments', payment.paymentId), {
      status: 'verified',
      adminNote: adminNote.trim().slice(0, 240),
      activatedValidUntil: validUntilTs,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'shops', shop.shopId), {
      planType: 'paid',
      planName: payment.planName.slice(0, 80),
      validUntil: validUntilTs,
      lastPaymentId: payment.paymentId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newValidUntil;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `subscriptionPayments/${payment.paymentId}`);
  }
}

export async function rejectSubscriptionPaymentAdmin(
  paymentId: string,
  adminNote = ''
): Promise<void> {
  try {
    await updateDoc(doc(db, 'subscriptionPayments', paymentId), {
      status: 'rejected',
      adminNote: adminNote.trim().slice(0, 240),
      activatedValidUntil: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `subscriptionPayments/${paymentId}`);
  }
}
