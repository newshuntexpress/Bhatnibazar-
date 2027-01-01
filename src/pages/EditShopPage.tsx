import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LocateFixed, Upload, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { fetchActiveCategories, fetchMyShops, updateShopProfile } from '../lib/firestoreService';
import { BHATNI_DEFAULT_LAT, BHATNI_DEFAULT_LNG, computeGeohash } from '../lib/geo';
import { deleteMediaIfOwned, uploadCompressedImage } from '../lib/imageCompression';
import { clampStr, formatFirestoreSaveError, isValidPhone, isValidPincode, sanitizePhone } from '../lib/validation';
import type { Category, Shop } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { SmartImage } from '../components/SmartImage';
import { CategoryPicker } from '../components/CategoryPicker';

export function EditShopPage() {
  const { lang, t } = useLanguage();
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageMeta('Edit Shop Profile – Bhatni Bazar', 'Update your shop contact details, hours, location, banner, and photos.');

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [categoryId, setCategoryId] = useState('grocery');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [description, setDescription] = useState('');
  const [openingTime, setOpeningTime] = useState('09:00');
  const [closingTime, setClosingTime] = useState('21:00');
  const [isOpen, setIsOpen] = useState(true);
  const [bannerUrl, setBannerUrl] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/login');
      return;
    }
    Promise.all([fetchActiveCategories(), fetchMyShops(user.uid)])
      .then(([cats, shops]) => {
        setCategories(cats);
        const s = shops[0] || null;
        setShop(s);
        if (s) {
          setShopName(s.shopName || '');
          setOwnerName(s.ownerName || '');
          setCategoryId(s.categoryId || 'grocery');
          setPhone(s.phone || '');
          setWhatsapp(s.whatsapp || '');
          setEmail(s.email || '');
          setAddress(s.address || '');
          setVillage(s.village || '');
          setDistrict(s.district || '');
          setStateName(s.state || '');
          setPincode(s.pincode || '');
          setLatitude(Number.isFinite(s.latitude) ? String(s.latitude) : String(BHATNI_DEFAULT_LAT));
          setLongitude(Number.isFinite(s.longitude) ? String(s.longitude) : String(BHATNI_DEFAULT_LNG));
          setDescription(s.description || '');
          setOpeningTime(s.openingTime && s.openingTime.length >= 4 ? s.openingTime : '09:00');
          setClosingTime(s.closingTime && s.closingTime.length >= 4 ? s.closingTime : '21:00');
          setIsOpen(s.isOpen ?? true);
          setBannerUrl(s.bannerUrl || '');
          setPhotoUrls(Array.isArray(s.photoUrls) ? s.photoUrls.filter(Boolean).slice(0, 8) : []);
        }
      })
      .catch((err) => {
        showToast(formatFirestoreSaveError(err, lang), 'error');
      })
      .finally(() => setLoading(false));
  }, [authReady, user, navigate, lang, showToast]);

  const handleCaptureGps = () => {
    if (!navigator.geolocation) return showToast(t('locationUnsupported'), 'error');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        showToast('GPS location updated.', 'success');
      },
      () => showToast(t('locationDenied'), 'error'),
      { enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !shop) return;
    if (!user.emailVerified) {
      return showToast(
        lang === 'hi'
          ? 'बदलाव सहेजने से पहले अपना ईमेल सत्यापित करें।'
          : 'Please verify your email before saving shop changes.',
        'error'
      );
    }
    if (shop.approvalStatus === 'blocked') {
      return showToast(
        lang === 'hi'
          ? 'यह दुकान एडमिन द्वारा ब्लॉक की गई है, इसलिए बदलाव सहेजे नहीं जा सकते।'
          : 'This shop is blocked by an administrator and cannot be edited.',
        'error'
      );
    }
    if (clampStr(shopName, 100).length < 2) return showToast('Shop name must be at least 2 characters.', 'error');
    if (clampStr(ownerName, 80).length < 2) return showToast('Owner name must be at least 2 characters.', 'error');
    if (!isValidPhone(phone) || !isValidPhone(whatsapp)) return showToast('Enter valid phone and WhatsApp numbers.', 'error');
    if (clampStr(address, 300).length < 5) return showToast('Address must be at least 5 characters.', 'error');
    if (clampStr(village, 80).length < 2 || clampStr(district, 80).length < 2 || clampStr(stateName, 80).length < 2) {
      return showToast('Village, district, and state must each be at least 2 characters.', 'error');
    }
    if (!isValidPincode(pincode)) return showToast('Enter a valid 6-digit PIN code.', 'error');

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return showToast('Invalid coordinates (latitude -90 to 90, longitude -180 to 180).', 'error');
    }

    setBusy(true);
    try {
      let nextBanner = bannerUrl;
      if (bannerFile) {
        const uploaded = await uploadCompressedImage(bannerFile, 'shop', 1080);
        if (bannerUrl && bannerUrl !== uploaded) {
          void deleteMediaIfOwned(bannerUrl);
        }
        nextBanner = uploaded;
      }
      const nextPhotos = [...photoUrls];
      for (const file of newPhotos) {
        if (nextPhotos.length >= 8) break;
        const url = await uploadCompressedImage(file, 'shop', 960);
        nextPhotos.push(url);
      }

      await updateShopProfile(shop.shopId, {
        shopName: clampStr(shopName, 100),
        ownerName: clampStr(ownerName, 80),
        categoryId: categoryId || 'grocery',
        phone: sanitizePhone(phone),
        whatsapp: sanitizePhone(whatsapp),
        email: clampStr(email, 120),
        address: clampStr(address, 300),
        village: clampStr(village, 80),
        district: clampStr(district, 80),
        state: clampStr(stateName, 80),
        pincode: pincode.trim(),
        latitude: lat,
        longitude: lng,
        geohash: computeGeohash(lat, lng),
        bannerUrl: nextBanner || '',
        photoUrls: nextPhotos.slice(0, 8),
        description: clampStr(description, 1000),
        openingTime: openingTime && openingTime.length >= 4 ? openingTime : '09:00',
        closingTime: closingTime && closingTime.length >= 4 ? closingTime : '21:00',
        isOpen: Boolean(isOpen),
      });

      showToast(lang === 'hi' ? 'दुकान प्रोफ़ाइल अपडेट हो गई।' : 'Shop profile updated.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(formatFirestoreSaveError(err, lang, 'Update failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-12"><div className="h-80 rounded-2xl bg-[#F5F7F5] animate-pulse" /></div>;
  }

  if (!shop) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <Link to="/register" className="btn-3d-primary inline-block px-5 py-2.5 rounded-xl text-sm font-semibold">
          {t('forShopkeepersBtn')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/dashboard" className="btn-3d-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold mb-4">
        <ArrowLeft className="w-4 h-4" />
        {t('navDashboard')}
      </Link>
      <h1 className="font-display font-bold text-2xl text-[#142019] mb-6">{t('editShop')}</h1>

      {shop.approvalStatus === 'blocked' && (
        <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm">
          {lang === 'hi'
            ? 'आपकी दुकान एडमिन द्वारा ब्लॉक की गई है। जब तक एडमिन अनब्लॉक नहीं करते, तब तक बदलाव सहेजे नहीं जा सकते।'
            : 'Your shop is currently blocked by an administrator. Changes cannot be saved until it is unblocked.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="surface-3d rounded-3xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Shop Name" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner Name" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm tabular-nums" />
          <input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm tabular-nums" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Public Business Email (optional)" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm sm:col-span-2" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#142019] mb-1.5">
            {lang === 'hi' ? 'दुकान की श्रेणी *' : 'Shop Category *'}
          </label>
          <CategoryPicker
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            lang={lang}
          />
        </div>

        <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className="w-full h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <input required value={village} onChange={(e) => setVillage(e.target.value)} placeholder="Village/Town" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="PIN Code" className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm tabular-nums" />
        </div>

        <div className="p-4 rounded-2xl bg-[#F5F7F5] border border-[#E2E8E3] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#142019]">Google Maps Coordinates</span>
            <button type="button" onClick={handleCaptureGps} className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">
              <LocateFixed className="w-3.5 h-3.5 text-[#FACC15]" /> Update GPS
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} className="h-11 px-3 rounded-xl bg-white border border-[#E2E8E3] text-sm tabular-nums" />
            <input required type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} className="h-11 px-3 rounded-xl bg-white border border-[#E2E8E3] text-sm tabular-nums" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <input required type="time" value={openingTime} onChange={(e) => setOpeningTime(e.target.value)} className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
          <input required type="time" value={closingTime} onChange={(e) => setClosingTime(e.target.value)} className="h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm" />
        </div>

        <textarea rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Shop description" className="w-full p-3 rounded-xl border border-[#E2E8E3] text-sm" />

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} className="w-4 h-4 accent-[#14532D]" />
          <span>{lang === 'hi' ? 'दुकान अभी खुली है' : 'Shop is currently Open'}</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block p-4 rounded-2xl border border-dashed border-[#16A34A]/60 bg-[#F5F7F5] cursor-pointer text-xs">
            <div className="flex items-center gap-2 text-sm font-medium text-[#14532D]"><Upload className="w-4 h-4" /> Replace Banner</div>
            <p className="mt-1 text-[#4F5F55]">{bannerFile ? bannerFile.name : 'Choose image'}</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setBannerFile(e.target.files?.[0] || null)} />
          </label>
          <label className="block p-4 rounded-2xl border border-dashed border-[#16A34A]/60 bg-[#F5F7F5] cursor-pointer text-xs">
            <div className="flex items-center gap-2 text-sm font-medium text-[#14532D]"><Upload className="w-4 h-4" /> Add More Photos</div>
            <p className="mt-1 text-[#4F5F55]">{newPhotos.length > 0 ? `${newPhotos.length} selected` : `${photoUrls.length}/8 saved`}</p>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setNewPhotos(Array.from(e.target.files || []))} />
          </label>
        </div>

        {bannerUrl && !bannerFile && (
          <div className="w-full max-w-xs aspect-[16/9] rounded-xl overflow-hidden border border-[#E2E8E3]">
            <SmartImage src={bannerUrl} alt={shopName} className="w-full h-full object-cover" />
          </div>
        )}

        {photoUrls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photoUrls.map((url, idx) => (
              <div key={`${url}-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#E2E8E3]">
                <SmartImage src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button type="submit" disabled={busy || shop.approvalStatus === 'blocked'} className="btn-3d-primary w-full min-h-[48px] rounded-xl font-semibold text-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">
          {busy ? t('loading') : lang === 'hi' ? 'बदलाव सहेजें' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
