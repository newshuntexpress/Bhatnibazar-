import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  X,
  Ban,
  Star,
  Trash2,
  ShieldAlert,
  Plus,
  RefreshCw,
  LogOut,
  ExternalLink,
  Layers,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Upload,
  Search,
  Copy,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import {
  deleteBannerAdmin,
  deleteCategoryAdmin,
  deleteProductRecord,
  deleteShopAdmin,
  fetchAdminStats,
  fetchAllAdCategoriesAdmin,
  fetchAllBannersAdmin,
  fetchAllCategoriesAdmin,
  fetchAllProductsAdmin,
  fetchAllShopsAdmin,
  fetchAllStaffRolesAdmin,
  fetchAllSubscriptionPaymentsAdmin,
  fetchAllSubscriptionPlansAdmin,
  fetchContactSettings,
  fetchPaymentSettings,
  moderateBannerAdmin,
  saveBannerAdmin,
  saveCategoryAdmin,
  seedDefaultCategoriesAdmin,
  updateShopApprovalAdmin,
  updateShopFeaturedAdmin,
} from '../lib/firestoreService';
import {
  DEFAULT_CONTACT_SETTINGS,
  type ContactSettings,
} from '../lib/contactSettings';
import {
  DEFAULT_PAYMENT_SETTINGS,
  type PaymentSettings,
  type SubscriptionPayment,
  type SubscriptionPlan,
} from '../lib/subscription';
import { generateDocId, getShopkeeperUniqueId } from '../lib/geo';
import { ROLE_META, getRoleLabel } from '../lib/roles';
import { formatFirestoreSaveError, formatINR } from '../lib/validation';
import type {
  AdCategory,
  ApprovalStatus,
  Banner,
  Category,
  Product,
  Shop,
  StaffAssignment,
} from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { TeamRolesTab } from './admin/TeamRolesTab';
import { AdCategoriesTab } from './admin/AdCategoriesTab';
import { SubscriptionsTab } from './admin/SubscriptionsTab';
import { SubscriptionPlansTab } from './admin/SubscriptionPlansTab';
import { ContactSettingsTab } from './admin/ContactSettingsTab';
import { SmartImage } from '../components/SmartImage';
import { CategoryIcon, CATEGORY_ICON_OPTIONS } from '../components/CategoryIcon';
import { CATEGORY_IMAGES, getNextDisplayOrder } from '../lib/categories';
import { uploadCompressedImage } from '../lib/imageCompression';

type Tab = 'shops' | 'products' | 'categories' | 'adCategories' | 'banners' | 'subscriptions' | 'plans' | 'contact' | 'team';

export function AdminDashboardPage() {
  const { lang, t } = useLanguage();
  const {
    user,
    authReady,
    isAdmin,
    isSuperAdmin,
    isManagerOrAdmin,
    isStaffPanel,
    staffRole,
    staffRecord,
    logout,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageMeta(
    'Admin Panel – Bhatni Bazar',
    'Manage team roles, approve shops, moderate products, configure shop categories, ad categories, and banners.'
  );

  const [tab, setTab] = useState<Tab>('shops');
  const [stats, setStats] = useState({
    totalShops: 0,
    approvedShops: 0,
    pendingShops: 0,
    rejectedShops: 0,
    totalProducts: 0,
    totalCategories: 0,
    totalAdCategories: 0,
    totalStaff: 0,
  });
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [adCategories, setAdCategories] = useState<AdCategory[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [staff, setStaff] = useState<StaffAssignment[]>([]);
  const [subPlans, setSubPlans] = useState<SubscriptionPlan[]>([]);
  const [subPayments, setSubPayments] = useState<SubscriptionPayment[]>([]);
  const [paySettings, setPaySettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [contactSettings, setContactSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteShopId, setConfirmDeleteShopId] = useState<string | null>(null);
  const [shopSearch, setShopSearch] = useState('');

  // Shop Category creation / edit state
  const catFormRef = useRef<HTMLFormElement | null>(null);
  const catEnInputRef = useRef<HTMLInputElement | null>(null);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catId, setCatId] = useState('');
  const [catEn, setCatEn] = useState('');
  const [catHi, setCatHi] = useState('');
  const [catIcon, setCatIcon] = useState('Store');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);
  const [catImg, setCatImg] = useState('');
  const [catImgFile, setCatImgFile] = useState<File | null>(null);
  const [catImgPreview, setCatImgPreview] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Banner creation state
  const [bTitle, setBTitle] = useState('');
  const [bTitleHi, setBTitleHi] = useState('');
  const [bSub, setBSub] = useState('');
  const [bImg, setBImg] = useState('');
  const [bImgFile, setBImgFile] = useState<File | null>(null);
  const [bTarget, setBTarget] = useState('/shops');
  const [bAdCategoryId, setBAdCategoryId] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [st, sList, pList, cList, acList, bList, stList, plList, spList, pCfg, cCfg] = await Promise.all([
        fetchAdminStats(isAdmin),
        fetchAllShopsAdmin(),
        fetchAllProductsAdmin(),
        fetchAllCategoriesAdmin(),
        fetchAllAdCategoriesAdmin().catch(() => [] as AdCategory[]),
        fetchAllBannersAdmin(),
        isAdmin ? fetchAllStaffRolesAdmin().catch(() => [] as StaffAssignment[]) : Promise.resolve([] as StaffAssignment[]),
        fetchAllSubscriptionPlansAdmin().catch(() => [] as SubscriptionPlan[]),
        fetchAllSubscriptionPaymentsAdmin().catch(() => [] as SubscriptionPayment[]),
        fetchPaymentSettings().catch(() => DEFAULT_PAYMENT_SETTINGS),
        fetchContactSettings().catch(() => DEFAULT_CONTACT_SETTINGS),
      ]);
      setStats(st);
      setShops(sList);
      setProducts(pList);
      setCategories(cList);
      setAdCategories(acList);
      setBanners(bList);
      setStaff(stList);
      setSubPlans(plList);
      setSubPayments(spList);
      setPaySettings(pCfg);
      setContactSettings(cCfg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !isStaffPanel) return;
    void loadAll();
  }, [authReady, isStaffPanel, isAdmin]);

  useEffect(() => {
    if (editingCatId) return;
    setCatOrder(String(getNextDisplayOrder(categories)));
  }, [categories, editingCatId]);

  useEffect(() => {
    if (!catImgFile) {
      setCatImgPreview('');
      return;
    }
    const obj = URL.createObjectURL(catImgFile);
    setCatImgPreview(obj);
    return () => {
      URL.revokeObjectURL(obj);
    };
  }, [catImgFile]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-40 rounded-2xl bg-[#EEF3EF] animate-pulse" />
      </div>
    );
  }

  if (!user || !isStaffPanel || !staffRole) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="surface-3d rounded-3xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl icon-3d text-red-700 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#142019]">
            {lang === 'hi' ? 'पहुंच अस्वीकृत' : 'Access Denied'}
          </h1>
          <p className="mt-2 text-sm text-[#4B5B51]">
            {lang === 'hi'
              ? 'यह पैनल केवल Admin, Manager, Branch Manager और Area Manager के लिए है।'
              : 'Only verified Admins, Managers, Branch Managers, and Area Managers can access this panel.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/admin/login"
              className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              {lang === 'hi' ? 'एडमिन लॉगिन' : 'Admin Login'}
            </Link>
            <Link
              to="/"
              className="btn-3d-soft px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              {t('navHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const setApproval = async (shopId: string, status: ApprovalStatus) => {
    try {
      await updateShopApprovalAdmin(shopId, status);
      showToast(`Shop marked ${status}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const toggleFeatured = async (s: Shop) => {
    try {
      await updateShopFeaturedAdmin(s.shopId, !s.isFeatured, s.featuredOrder || 1);
      showToast(s.isFeatured ? 'Removed from featured.' : 'Marked as featured.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleDeleteShop = async (shopId: string) => {
    try {
      await deleteShopAdmin(shopId);
      setConfirmDeleteShopId(null);
      showToast('Shop deleted.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleSeedCategories = async () => {
    setSeeding(true);
    try {
      await seedDefaultCategoriesAdmin();
      showToast('15 default categories saved to Firestore.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not initialize categories.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatId('');
    setCatEn('');
    setCatHi('');
    setCatIcon('Store');
    setCatOrder(String(getNextDisplayOrder(categories)));
    setCatActive(true);
    setCatImg('');
    setCatImgFile(null);
  };

  const startEditCategory = (c: Category) => {
    setEditingCatId(c.categoryId);
    setCatId(c.categoryId);
    setCatEn(c.nameEnglish);
    setCatHi(c.nameHindi);
    setCatIcon(c.icon || 'Store');
    setCatOrder(String(c.displayOrder));
    setCatActive(Boolean(c.isActive));
    setCatImg(c.imageUrl || '');
    setCatImgFile(null);
    window.setTimeout(() => {
      catFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      catEnInputRef.current?.focus({ preventScroll: true });
    }, 40);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = editingCatId
      ? editingCatId
      : catId.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
    if (cleanId.length < 2) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही श्रेणी ID दर्ज करें (कम से कम 2 अक्षर, केवल a-z, 0-9, - या _)।'
          : 'Enter a valid category ID (at least 2 chars: a-z, 0-9, - or _).',
        'error'
      );
      return;
    }
    const cleanEn = catEn.trim();
    const cleanHi = catHi.trim();
    if (cleanEn.length < 2 || cleanEn.length > 60) {
      showToast(
        lang === 'hi'
          ? 'अंग्रेज़ी नाम 2 से 60 अक्षरों के बीच होना चाहिए।'
          : 'English name must be between 2 and 60 characters.',
        'error'
      );
      return;
    }
    if (cleanHi.length < 1 || cleanHi.length > 60) {
      showToast(
        lang === 'hi'
          ? 'हिंदी नाम 1 से 60 अक्षरों के बीच होना चाहिए।'
          : 'Hindi name must be between 1 and 60 characters.',
        'error'
      );
      return;
    }
    const parsedOrder =
      catOrder.trim() === ''
        ? editingCatId
          ? 1
          : getNextDisplayOrder(categories)
        : Number(catOrder);
    if (!Number.isFinite(parsedOrder) || parsedOrder < 0 || parsedOrder > 999) {
      showToast(
        lang === 'hi'
          ? 'Order नंबर 0 से 999 के बीच रखें।'
          : 'Display order must be between 0 and 999.',
        'error'
      );
      return;
    }
    const rawImg = catImg.trim();
    if (
      !catImgFile &&
      rawImg &&
      !(
        rawImg.startsWith('https://') ||
        rawImg.startsWith('/src/assets/') ||
        /^media:[a-zA-Z0-9_-]+$/.test(rawImg)
      )
    ) {
      showToast(
        lang === 'hi'
          ? 'इमेज URL https:// से शुरू होना चाहिए या सीधे फोटो अपलोड करें।'
          : 'Image URL must start with https:// (or upload a photo directly).',
        'error'
      );
      return;
    }

    setSavingCat(true);
    try {
      let finalImg = rawImg;
      if (catImgFile) {
        finalImg = await uploadCompressedImage(catImgFile, 'category', 720);
      }
      await saveCategoryAdmin(
        {
          categoryId: cleanId,
          nameEnglish: cleanEn,
          nameHindi: cleanHi,
          icon: catIcon || 'Store',
          imageUrl: finalImg,
          isActive: catActive,
          displayOrder: Math.round(parsedOrder),
        },
        !editingCatId
      );
      showToast(
        editingCatId
          ? lang === 'hi'
            ? 'श्रेणी सफलतापूर्वक अपडेट हो गई!'
            : 'Category updated successfully!'
          : lang === 'hi'
          ? 'नई श्रेणी सेव हो गई!'
          : 'Category saved!',
        'success'
      );
      resetCategoryForm();
      await loadAll();
    } catch (err) {
      showToast(
        formatFirestoreSaveError(
          err,
          lang,
          lang === 'hi' ? 'श्रेणी सेव नहीं हो पाई।' : 'Could not save category.'
        ),
        'error'
      );
    } finally {
      setSavingCat(false);
    }
  };

  const toggleCategoryActive = async (c: Category) => {
    try {
      await saveCategoryAdmin(
        {
          categoryId: c.categoryId,
          nameEnglish: c.nameEnglish,
          nameHindi: c.nameHindi,
          icon: c.icon,
          imageUrl: c.imageUrl || '',
          isActive: !c.isActive,
          displayOrder: c.displayOrder,
        },
        false
      );
      showToast(
        !c.isActive
          ? lang === 'hi'
            ? 'श्रेणी सक्रिय कर दी गई।'
            : 'Category activated.'
          : lang === 'hi'
          ? 'श्रेणी छुपा दी गई।'
          : 'Category hidden.',
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(
        formatFirestoreSaveError(
          err,
          lang,
          lang === 'hi' ? 'श्रेणी अपडेट नहीं हो पाई।' : 'Update failed.'
        ),
        'error'
      );
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let finalImg = bImg.trim();
      if (bImgFile) {
        finalImg = await uploadCompressedImage(bImgFile, 'banner', 1080);
      }
      if (!finalImg) {
        showToast(lang === 'hi' ? 'कृपया बैनर फोटो अपलोड करें या URL दर्ज करें।' : 'Please upload a banner photo or enter an image URL.', 'error');
        return;
      }
      await saveBannerAdmin(
        {
          bannerId: generateDocId('banner'),
          title: bTitle.trim(),
          titleHindi: bTitleHi.trim(),
          subtitle: bSub.trim(),
          imageUrl: finalImg,
          targetUrl: bTarget.trim() || '/shops',
          adCategoryId: bAdCategoryId,
          isActive: true,
          displayOrder: banners.length + 1,
        },
        true
      );
      setBTitle('');
      setBTitleHi('');
      setBSub('');
      setBImg('');
      setBImgFile(null);
      setBAdCategoryId('');
      showToast('Banner created.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banner save failed.', 'error');
    }
  };

  const roleMeta = ROLE_META[staffRole];

  const tabLabels: { key: Tab; label: string }[] = [
    { key: 'shops', label: lang === 'hi' ? `दुकानें (${shops.length})` : `Shops (${shops.length})` },
    { key: 'products', label: lang === 'hi' ? `उत्पाद (${products.length})` : `Products (${products.length})` },
    { key: 'categories', label: lang === 'hi' ? `श्रेणियाँ (${categories.length})` : `Categories (${categories.length})` },
    { key: 'adCategories', label: lang === 'hi' ? `Ad Categories (${adCategories.length})` : `Ad Categories (${adCategories.length})` },
    { key: 'banners', label: lang === 'hi' ? `बैनर / Ads (${banners.length})` : `Banners (${banners.length})` },
    {
      key: 'subscriptions',
      label:
        lang === 'hi'
          ? `वैलिडिटी व पेमेंट (${subPayments.filter((p) => p.status === 'pending').length})`
          : `Subscriptions (${subPayments.filter((p) => p.status === 'pending').length})`,
    },
    {
      key: 'plans',
      label:
        lang === 'hi'
          ? `रिन्यूअल प्लान (${subPlans.length || 3})`
          : `Renewal Plans (${subPlans.length || 3})`,
    },
    {
      key: 'contact',
      label: lang === 'hi' ? 'संपर्क विवरण' : 'Contact Details',
    },
    ...(isAdmin
      ? [{ key: 'team' as Tab, label: lang === 'hi' ? `टीम व रोल (${staff.length + 1})` : `Team & Roles (${staff.length + 1})` }]
      : []),
  ];

  const adCatName = (id?: string) => {
    if (!id) return '';
    const found = adCategories.find((a) => a.adCategoryId === id);
    if (!found) return id;
    return lang === 'hi' ? found.nameHindi : found.nameEnglish;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="surface-3d rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#142019]">
              {lang === 'hi' ? 'एडमिन पैनल डैशबोर्ड' : `${t('navAdmin')} Dashboard`}
            </h1>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold shadow-sm ${roleMeta.badgeClass}`}>
              {isSuperAdmin && <Crown className="w-3.5 h-3.5" />}
              <span>
                {isSuperAdmin
                  ? lang === 'hi'
                    ? 'मुख्य एडमिन (Super Admin)'
                    : 'Primary Admin'
                  : getRoleLabel(staffRole, lang)}
              </span>
            </span>
          </div>
          <p className="text-sm text-[#4B5B51] mt-1">
            {user.email}
            {staffRecord?.assignedBranch ? ` · ${staffRecord.assignedBranch}` : ''}
            {staffRecord?.assignedArea ? ` (${staffRecord.assignedArea})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="btn-3d-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'hi' ? 'रिफ्रेश' : 'Refresh'}</span>
          </button>
          {isManagerOrAdmin && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCategories}
              className="btn-3d-accent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <Layers className="w-4 h-4" />
              <span>
                {seeding
                  ? t('loading')
                  : lang === 'hi'
                  ? '15 डिफ़ॉल्ट श्रेणियाँ जोड़ें'
                  : 'Init 15 Categories'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => logout().then(() => navigate('/'))}
            className="btn-3d-danger inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${isAdmin ? 'lg:grid-cols-8' : 'lg:grid-cols-7'}`}>
        <Kpi label={lang === 'hi' ? 'कुल दुकानें' : 'Shops'} value={stats.totalShops} />
        <Kpi label={lang === 'hi' ? 'स्वीकृत' : 'Approved'} value={stats.approvedShops} />
        <Kpi label={lang === 'hi' ? 'बाकी' : 'Pending'} value={stats.pendingShops} />
        <Kpi label={lang === 'hi' ? 'अस्वीकृत' : 'Rejected'} value={stats.rejectedShops} />
        <Kpi label={lang === 'hi' ? 'उत्पाद' : 'Products'} value={stats.totalProducts} />
        <Kpi label={lang === 'hi' ? 'श्रेणियाँ' : 'Categories'} value={stats.totalCategories} />
        <Kpi label="Ad Categories" value={stats.totalAdCategories} />
        {isAdmin && (
          <Kpi label={lang === 'hi' ? 'टीम सदस्य' : 'Team'} value={stats.totalStaff + 1} />
        )}
      </div>

      {/* 3D Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {tabLabels.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
              tab === key ? 'btn-3d-primary' : 'btn-3d-soft'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#EEF3EF] animate-pulse" />
      ) : tab === 'team' && isAdmin ? (
        <TeamRolesTab staff={staff} onReload={loadAll} />
      ) : tab === 'subscriptions' ? (
        <SubscriptionsTab
          shops={shops}
          plans={subPlans}
          payments={subPayments}
          settings={paySettings}
          canEdit={isManagerOrAdmin}
          onReload={loadAll}
        />
      ) : tab === 'plans' ? (
        <SubscriptionPlansTab
          plans={subPlans}
          settings={paySettings}
          canEdit={isManagerOrAdmin}
          onReload={loadAll}
        />
      ) : tab === 'adCategories' ? (
        <AdCategoriesTab adCategories={adCategories} canEdit={isManagerOrAdmin} onReload={loadAll} />
      ) : tab === 'contact' ? (
        <ContactSettingsTab
          settings={contactSettings}
          canEdit={isManagerOrAdmin}
          onReload={loadAll}
        />
      ) : tab === 'shops' ? (() => {
        const q = shopSearch.trim().toLowerCase();
        const filteredShops = q
          ? shops.filter((s) => {
              const uidCode = getShopkeeperUniqueId(s).toLowerCase();
              return (
                s.ownerName.toLowerCase().includes(q) ||
                s.shopName.toLowerCase().includes(q) ||
                uidCode.includes(q) ||
                s.shopId.toLowerCase().includes(q) ||
                s.phone.toLowerCase().includes(q) ||
                s.email.toLowerCase().includes(q) ||
                s.pincode.toLowerCase().includes(q)
              );
            })
          : shops;

        return (
          <div className="space-y-4">
            {/* Shopkeeper Search Bar (by Name, Shop Name, or Unique ID) */}
            <div className="surface-3d rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#4B5B51] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'नाम, दुकान या Unique ID (जैसे BB-...) से खोजें...'
                      : 'Search by shopkeeper name, shop name, or Unique ID (BB-...)...'
                  }
                  aria-label={lang === 'hi' ? 'दुकानदार खोजें' : 'Search shopkeepers'}
                  className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE5DE] bg-white text-sm text-[#142019] focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
                {shopSearch && (
                  <button
                    type="button"
                    onClick={() => setShopSearch('')}
                    aria-label={lang === 'hi' ? 'खोज साफ करें' : 'Clear search'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#4B5B51] hover:bg-[#EEF3EF] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="text-xs font-semibold text-[#4B5B51] whitespace-nowrap px-1">
                {lang === 'hi'
                  ? `परिणाम: ${filteredShops.length} / ${shops.length}`
                  : `Showing: ${filteredShops.length} / ${shops.length}`}
              </div>
            </div>

            <div className="surface-3d rounded-3xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#EEF3EF] text-xs font-semibold text-[#4B5B51] border-b border-[#DCE5DE]">
                  <tr>
                    <th className="p-4">{lang === 'hi' ? 'Unique ID' : 'Unique ID'}</th>
                    <th className="p-4">Shop</th>
                    <th className="p-4">Owner / Contact</th>
                    <th className="p-4">PIN</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DE]">
                  {filteredShops.map((s) => {
                    const uniqueId = getShopkeeperUniqueId(s);
                    return (
                      <tr key={s.shopId}>
                        <td className="p-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(uniqueId).then(
                                () =>
                                  showToast(
                                    lang === 'hi'
                                      ? `${uniqueId} कॉपी हो गया!`
                                      : `${uniqueId} copied!`,
                                    'success'
                                  ),
                                () => {}
                              );
                            }}
                            title={lang === 'hi' ? 'Unique ID कॉपी करें' : 'Copy Unique ID'}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF5F0] hover:bg-[#E1EEE5] border border-[#CFE0D4] font-mono text-xs font-bold text-[#14532D] cursor-pointer transition-colors"
                          >
                            <span>{uniqueId}</span>
                            <Copy className="w-3 h-3 text-[#16A34A]" />
                          </button>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-[#142019] flex items-center gap-1.5">
                            <span>{s.shopName}</span>
                            {s.approvalStatus === 'approved' && (
                              <Link
                                to={`/shop/${s.slug}`}
                                title="View Public Shop"
                                className="text-[#16A34A] hover:text-[#14532D]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                          <div className="text-xs text-[#4B5B51]">
                            {s.categoryId} · {s.village}
                          </div>
                        </td>
                        <td className="p-4 text-xs text-[#4B5B51]">
                          <div className="text-[#142019] font-medium">{s.ownerName}</div>
                          <div className="tabular-nums">{s.phone}</div>
                        </td>
                        <td className="p-4 tabular-nums font-medium">{s.pincode}</td>
                        <td className="p-4 text-xs font-bold capitalize">
                          <span
                            className={
                              s.approvalStatus === 'approved'
                                ? 'text-[#15803D]'
                                : s.approvalStatus === 'pending'
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }
                          >
                            {s.approvalStatus}
                          </span>
                          {s.isFeatured && <span className="ml-2 text-[#14532D]">· Featured</span>}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            <button
                              type="button"
                              title="Approve"
                              aria-label="Approve"
                              onClick={() => setApproval(s.shopId, 'approved')}
                              className="btn-3d-fresh p-2 rounded-lg cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Reject"
                              aria-label="Reject"
                              onClick={() => setApproval(s.shopId, 'rejected')}
                              className="btn-3d-amber p-2 rounded-lg cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Block"
                              aria-label="Block"
                              onClick={() => setApproval(s.shopId, 'blocked')}
                              className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                            {isManagerOrAdmin && (
                              <button
                                type="button"
                                title="Toggle Featured"
                                aria-label="Toggle Featured"
                                onClick={() => toggleFeatured(s)}
                                className={`p-2 rounded-lg cursor-pointer ${
                                  s.isFeatured ? 'btn-3d-accent' : 'btn-3d-soft'
                                }`}
                              >
                                <Star className="w-4 h-4" />
                              </button>
                            )}
                            {isAdmin &&
                              (confirmDeleteShopId === s.shopId ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteShop(s.shopId)}
                                    className="btn-3d-danger px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    {lang === 'hi' ? 'हटाएं' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteShopId(null)}
                                    className="btn-3d-soft px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                                  >
                                    {lang === 'hi' ? 'नहीं' : 'No'}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  title="Delete"
                                  aria-label="Delete"
                                  onClick={() => setConfirmDeleteShopId(s.shopId)}
                                  className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredShops.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-[#4B5B51]">
                        {shops.length === 0
                          ? lang === 'hi'
                            ? 'अभी कोई दुकान पंजीकृत नहीं है।'
                            : 'No shops registered yet.'
                          : lang === 'hi'
                          ? `"${shopSearch}" से मेल खाने वाला कोई दुकानदार नहीं मिला।`
                          : `No shopkeeper found matching "${shopSearch}".`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })() : tab === 'products' ? (
        <div className="surface-3d rounded-3xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#EEF3EF] text-xs font-semibold text-[#4B5B51] border-b border-[#DCE5DE]">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Shop</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                {isManagerOrAdmin && <th className="p-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5DE]">
              {products.map((p) => (
                <tr key={p.productId}>
                  <td className="p-4 font-medium text-[#142019]">{p.productName}</td>
                  <td className="p-4 text-xs text-[#4B5B51]">{p.shopName}</td>
                  <td className="p-4 tabular-nums">{formatINR(p.price)}</td>
                  <td className="p-4 text-xs capitalize">{p.shopApprovalStatus}</td>
                  {isManagerOrAdmin && (
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        aria-label="Delete product"
                        onClick={() =>
                          deleteProductRecord(p.productId)
                            .then(() => {
                              showToast('Product removed.', 'success');
                              return loadAll();
                            })
                            .catch((err) => {
                              showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
                            })
                        }
                        className="btn-3d-danger p-2 rounded-lg cursor-pointer inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={isManagerOrAdmin ? 5 : 4} className="p-10 text-center text-[#4B5B51]">
                    {lang === 'hi'
                      ? 'अभी कोई उत्पाद जोड़ा नहीं गया है।'
                      : 'No products listed yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'categories' ? (
        <div className="space-y-6">
          {isManagerOrAdmin && (
            <form
              ref={catFormRef}
              onSubmit={handleSaveCategory}
              className={`surface-3d p-4 sm:p-5 rounded-3xl space-y-3.5 transition-shadow ${
                editingCatId ? 'ring-2 ring-[#FACC15] shadow-lg' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-bold text-base text-[#142019]">
                    {editingCatId
                      ? lang === 'hi'
                        ? 'दुकान श्रेणी संपादित करें'
                        : 'Edit Shop Category'
                      : lang === 'hi'
                      ? 'नई दुकान श्रेणी जोड़ें'
                      : 'Add Shop Category'}
                  </span>
                  {editingCatId && (
                    <span className="px-2 py-0.5 rounded-md bg-[#FEF9C3] border border-[#FDE047] text-[11px] font-mono font-bold text-[#14532D]">
                      {editingCatId}
                    </span>
                  )}
                </div>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="btn-3d-soft px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <input
                  required
                  readOnly={Boolean(editingCatId)}
                  maxLength={64}
                  value={catId}
                  onChange={(e) => setCatId(e.target.value)}
                  placeholder="ID (e.g. bakery)"
                  className={`h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm ${
                    editingCatId ? 'bg-[#EEF3EF] text-[#4B5B51]' : 'bg-white'
                  }`}
                />
                <input
                  ref={catEnInputRef}
                  required
                  maxLength={60}
                  value={catEn}
                  onChange={(e) => setCatEn(e.target.value)}
                  placeholder="English Name"
                  className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
                <input
                  required
                  maxLength={60}
                  value={catHi}
                  onChange={(e) => setCatHi(e.target.value)}
                  placeholder="Hindi Name"
                  className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  aria-label="Category icon"
                  className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
                >
                  {CATEGORY_ICON_OPTIONS.map((iconName) => (
                    <option key={iconName} value={iconName}>
                      {iconName}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  title={
                    lang === 'hi'
                      ? 'नई श्रेणी के लिए अगला सीरियल नंबर अपने-आप भर जाता है (चाहें तो बदल सकते हैं)'
                      : 'Automatically fills the next serial number for new categories (editable)'
                  }
                  placeholder={lang === 'hi' ? 'S.No. (ऑटो)' : 'S.No. (Auto)'}
                  className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm tabular-nums"
                />
                <button
                  type="submit"
                  disabled={savingCat}
                  className="btn-3d-primary h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingCat
                      ? lang === 'hi'
                        ? 'सेव हो रहा...'
                        : 'Saving...'
                      : editingCatId
                      ? lang === 'hi'
                        ? 'अपडेट करें'
                        : 'Update'
                      : lang === 'hi'
                      ? 'सेव करें'
                      : 'Save'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1">
                <label className="md:col-span-5 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 border-dashed border-[#16A34A]/50 bg-[#F5F7F5] text-xs font-semibold text-[#14532D] cursor-pointer hover:bg-white transition-colors min-h-[46px]">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {catImgFile
                      ? catImgFile.name
                      : lang === 'hi'
                      ? 'श्रेणी की फोटो अपलोड करें (JPG, PNG, WebP)'
                      : 'Upload Category Image (JPG, PNG, WebP)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => setCatImgFile(e.target.files?.[0] || null)}
                  />
                </label>

                <input
                  maxLength={1000}
                  value={catImg}
                  onChange={(e) => setCatImg(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'या https:// इमेज URL डालें (वैकल्पिक)'
                      : 'Or paste https:// Image URL (optional)'
                  }
                  className="md:col-span-4 h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-xs sm:text-sm"
                />

                <div className="md:col-span-3 flex items-center gap-2.5 justify-between md:justify-end">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142019] cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={catActive}
                      onChange={(e) => setCatActive(e.target.checked)}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span>{lang === 'hi' ? 'सक्रिय' : 'Active'}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] flex items-center justify-center shrink-0">
                      {catImgPreview ? (
                        <img src={catImgPreview} alt="Category preview" className="w-full h-full object-cover" />
                      ) : catImg ? (
                        <SmartImage
                          src={catImg}
                          alt="Category preview"
                          className="w-full h-full object-cover"
                          fallback={<CategoryIcon name={catIcon || 'Store'} className="w-3.5 h-3.5 text-[#14532D]" />}
                        />
                      ) : (
                        <CategoryIcon name={catIcon || 'Store'} className="w-3.5 h-3.5 text-[#14532D]/60" />
                      )}
                    </div>
                    {(catImg || catImgFile) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatImg('');
                          setCatImgFile(null);
                        }}
                        className="btn-3d-soft px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {lang === 'hi' ? 'हटाएं' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {categories.map((c) => {
              const thumb = c.imageUrl || CATEGORY_IMAGES[c.categoryId] || '';
              const isEditingThis = editingCatId === c.categoryId;
              return (
                <div
                  key={c.categoryId}
                  className={`surface-3d p-3.5 rounded-2xl flex items-center justify-between gap-2.5 ${
                    isEditingThis ? 'ring-2 ring-[#FACC15]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#EEF3EF] border border-[#DCE5DE] shrink-0 flex items-center justify-center">
                      {thumb ? (
                        <SmartImage
                          src={thumb}
                          alt={c.nameEnglish}
                          className="w-full h-full object-cover"
                          fallback={<CategoryIcon name={c.icon} className="w-4 h-4 text-[#14532D]" />}
                        />
                      ) : (
                        <CategoryIcon name={c.icon} className="w-4 h-4 text-[#14532D]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#142019] truncate">
                        {c.nameEnglish} / {c.nameHindi}
                      </div>
                      <div className="text-xs text-[#4B5B51] truncate">
                        ID: {c.categoryId} · Order {c.displayOrder} ·{' '}
                        <span className={c.isActive ? 'text-[#15803D] font-semibold' : 'text-red-700 font-semibold'}>
                          {c.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isManagerOrAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Edit category"
                        onClick={() => startEditCategory(c)}
                        className="btn-3d-soft px-2.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{lang === 'hi' ? 'बदलें' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Toggle category visibility"
                        onClick={() => toggleCategoryActive(c)}
                        className={`p-2 rounded-lg cursor-pointer ${c.isActive ? 'btn-3d-amber' : 'btn-3d-fresh'}`}
                      >
                        {c.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete category"
                        onClick={() =>
                          deleteCategoryAdmin(c.categoryId)
                            .then(() => {
                              showToast('Category deleted.', 'success');
                              if (editingCatId === c.categoryId) resetCategoryForm();
                              return loadAll();
                            })
                            .catch((err) => {
                              showToast(
                                formatFirestoreSaveError(err, lang, 'Delete failed.'),
                                'error'
                              );
                            })
                        }
                        className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {isManagerOrAdmin && (
            <form
              onSubmit={handleAddBanner}
              className="surface-3d grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 sm:p-5 rounded-3xl"
            >
              <input
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="Banner Title (English)"
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              />
              <input
                value={bTitleHi}
                onChange={(e) => setBTitleHi(e.target.value)}
                placeholder="Banner Title (Hindi)"
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              />
              <input
                value={bSub}
                onChange={(e) => setBSub(e.target.value)}
                placeholder="Subtitle"
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              />
              <input
                value={bImg}
                onChange={(e) => setBImg(e.target.value)}
                placeholder="Image URL (optional if uploading photo)"
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              />
              <input
                value={bTarget}
                onChange={(e) => setBTarget(e.target.value)}
                placeholder="Target path (/shops)"
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              />
              <select
                value={bAdCategoryId}
                onChange={(e) => setBAdCategoryId(e.target.value)}
                className="h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
              >
                <option value="">
                  {lang === 'hi' ? 'Ad Category चुनें (वैकल्पिक)' : 'Select Ad Category (optional)'}
                </option>
                {adCategories.map((ac) => (
                  <option key={ac.adCategoryId} value={ac.adCategoryId}>
                    {lang === 'hi' ? ac.nameHindi : ac.nameEnglish}
                  </option>
                ))}
              </select>
              <label className="sm:col-span-2 lg:col-span-3 flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-[#16A34A]/60 bg-[#F5F7F5] text-xs font-semibold text-[#14532D] cursor-pointer hover:bg-white transition-colors">
                <Upload className="w-4 h-4" />
                <span>
                  {bImgFile
                    ? bImgFile.name
                    : lang === 'hi'
                    ? 'बैनर फोटो सीधे अपलोड करें (JPG, PNG, WebP)'
                    : 'Upload Banner Photo Directly (JPG, PNG, WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setBImgFile(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="submit"
                className="btn-3d-primary sm:col-span-2 lg:col-span-3 h-11 rounded-xl text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'hi' ? 'बैनर / विज्ञापन जोड़ें' : 'Add Banner / Ad'}</span>
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => {
              const isShopkeeper = b.source === 'shopkeeper';
              const isApproved = !b.approvalStatus || b.approvalStatus === 'approved';
              return (
                <div
                  key={b.bannerId}
                  className="surface-3d p-4 rounded-2xl flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-20 h-12 rounded-lg overflow-hidden bg-[#EEF3EF] shrink-0">
                      <SmartImage src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#142019] truncate">{b.title}</span>
                        {isShopkeeper && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FEF9C3] text-[#14532D] text-[10px] font-bold">
                            {b.shopName || 'Shopkeeper'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#4B5B51] truncate">
                        {b.targetUrl}
                        {b.adCategoryId ? ` · ${adCatName(b.adCategoryId)}` : ''}
                        {' · '}
                        <span
                          className={
                            b.approvalStatus === 'rejected'
                              ? 'text-red-700 font-semibold'
                              : !isApproved
                              ? 'text-amber-700 font-semibold'
                              : b.isActive
                              ? 'text-[#15803D] font-semibold'
                              : 'text-stone-600 font-semibold'
                          }
                        >
                          {b.approvalStatus === 'rejected'
                            ? 'Rejected'
                            : !isApproved
                            ? 'Pending'
                            : b.isActive
                            ? 'Live'
                            : 'Hidden'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isManagerOrAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isApproved && (
                        <button
                          type="button"
                          title="Approve & Show Banner"
                          aria-label="Approve banner"
                          onClick={() =>
                            moderateBannerAdmin(b, 'approved', true)
                              .then(() => {
                                showToast('Banner approved & live.', 'success');
                                return loadAll();
                              })
                              .catch((err) =>
                                showToast(err instanceof Error ? err.message : 'Approval failed.', 'error')
                              )
                          }
                          className="btn-3d-fresh p-2 rounded-lg cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      {isApproved && (
                        <button
                          type="button"
                          title={b.isActive ? 'Hide Banner' : 'Show Banner'}
                          aria-label="Toggle banner visibility"
                          onClick={() =>
                            moderateBannerAdmin(b, 'approved', !b.isActive)
                              .then(() => {
                                showToast(b.isActive ? 'Banner hidden.' : 'Banner live.', 'success');
                                return loadAll();
                              })
                              .catch((err) =>
                                showToast(err instanceof Error ? err.message : 'Update failed.', 'error')
                              )
                          }
                          className={`p-2 rounded-lg cursor-pointer ${
                            b.isActive ? 'btn-3d-amber' : 'btn-3d-fresh'
                          }`}
                        >
                          {b.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Delete banner"
                        onClick={() =>
                          deleteBannerAdmin(b.bannerId)
                            .then(() => {
                              showToast('Banner deleted.', 'success');
                              return loadAll();
                            })
                            .catch((err) => {
                              showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
                            })
                        }
                        className="btn-3d-danger p-2 rounded-lg shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-3d rounded-2xl p-3.5">
      <div className="text-[11px] font-medium text-[#4B5B51] truncate">{label}</div>
      <div className="mt-1 font-display font-bold text-2xl text-[#142019] tabular-nums">
        {value}
      </div>
    </div>
  );
}
