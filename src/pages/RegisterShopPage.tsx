import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, LocateFixed, Upload, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { DEFAULT_CATEGORIES } from '../lib/categories';
import { createShopRecord, fetchActiveCategories } from '../lib/firestoreService';
import { BHATNI_DEFAULT_LAT, BHATNI_DEFAULT_LNG, computeGeohash, createSlug, generateDocId, generateShopkeeperId } from '../lib/geo';
import { uploadCompressedImage } from '../lib/imageCompression';
import { clampStr, isValidEmail, isValidPhone, isValidPincode, sanitizePhone } from '../lib/validation';
import type { Category } from '../lib/types';
import { usePageMeta } from '../lib/seo';
import { GoogleButton } from '../components/GoogleButton';
import { CategoryPicker } from '../components/CategoryPicker';

const PENDING_SHOP_KEY = 'bhatni_pending_shop_draft';

export function RegisterShopPage() {
  const { lang, t } = useLanguage();
  const { user, registerWithEmail, loginWithGoogle, resendVerification, reloadCurrentUser, ensureUserProfile } = useAuth();
  const { showToast } = useToast();

  usePageMeta(
    'Register Your Shop – Bhatni Bazar',
    'Register your local shop on Bhatni Bazar for free. Add photos, timings, GPS location, and reach customers directly via WhatsApp and phone.'
  );

  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [categoryId, setCategoryId] = useState('grocery');
  const [address, setAddress] = useState('');
  const [village, setVillage] = useState('Bhatni');
  const [district, setDistrict] = useState('Deoria');
  const [stateName, setStateName] = useState('Uttar Pradesh');
  const [pincode, setPincode] = useState('274701');
  const [latitude, setLatitude] = useState(String(BHATNI_DEFAULT_LAT));
  const [longitude, setLongitude] = useState(String(BHATNI_DEFAULT_LNG));
  const [description, setDescription] = useState('');
  const [openingTime, setOpeningTime] = useState('09:00');
  const [closingTime, setClosingTime] = useState('21:00');

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [locating, setLocating] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [createdShopkeeperId, setCreatedShopkeeperId] = useState('');
  const [awaitingVerification, setAwaitingVerification] = useState(false);

  useEffect(() => {
    fetchActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    if (user) {
      if (!email && user.email) setEmail(user.email);
      if (!ownerName && user.displayName) setOwnerName(user.displayName);
    }
  }, [user, email, ownerName]);

  const captureGps = () => {
    if (!navigator.geolocation) {
      showToast(t('locationUnsupported'), 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
        showToast(lang === 'hi' ? 'GPS लोकेशन सेट हो गई।' : 'GPS location captured.', 'success');
      },
      () => {
        setLocating(false);
        showToast(t('locationDenied'), 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleGoogleConnect = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      await loginWithGoogle();
      showToast(lang === 'hi' ? 'Google खाता जुड़ गया। अब नीचे दुकान की जानकारी भरें।' : 'Google account connected. Complete your shop details below.', 'success');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError(lang === 'hi' ? 'Google लॉगिन विंडो बंद कर दी गई। कृपया फिर से प्रयास करें।' : 'Google sign-in popup was closed. Please try again.');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(
          lang === 'hi'
            ? `यह डोमेन (${host}) अभी लॉगिन के लिए अधिकृत नहीं है। कृपया एडमिन से Firebase Authentication → Settings → Authorized domains में "${host}" जोड़ने के लिए कहें।`
            : `This domain (${host}) is not yet authorized for sign-in. Please ask the admin to add "${host}" in Firebase Authentication → Settings → Authorized domains.`
        );
      } else {
        setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const uploadImagesAndCreateShop = async (uid: string) => {
    const shopId = generateDocId('shop');
    const shopkeeperId = generateShopkeeperId();
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    let bannerUrl = '';
    if (bannerFile) {
      try {
        bannerUrl = await uploadCompressedImage(bannerFile, 'shop', 1080);
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'बैनर अपलोड नहीं हो सका (आप बाद में डैशबोर्ड से जोड़ सकते हैं)।'
            : 'Banner upload skipped (you can add it later from your dashboard).',
          'error'
        );
      }
    }

    const photoUrls: string[] = [];
    for (let i = 0; i < Math.min(photoFiles.length, 6); i++) {
      try {
        const url = await uploadCompressedImage(photoFiles[i], 'shop', 960);
        photoUrls.push(url);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'One photo could not be uploaded.',
          'error'
        );
      }
    }

    await createShopRecord({
      shopId,
      shopkeeperId,
      ownerUid: uid,
      shopName: clampStr(shopName, 100),
      slug: createSlug(shopName),
      categoryId,
      ownerName: clampStr(ownerName, 80),
      phone: sanitizePhone(phone),
      whatsapp: sanitizePhone(whatsapp),
      email: clampStr(email.toLowerCase(), 120),
      address: clampStr(address, 300),
      village: clampStr(village, 80),
      district: clampStr(district, 80),
      state: clampStr(stateName, 80),
      pincode: pincode.trim(),
      latitude: Number.isFinite(lat) ? lat : BHATNI_DEFAULT_LAT,
      longitude: Number.isFinite(lng) ? lng : BHATNI_DEFAULT_LNG,
      geohash: computeGeohash(Number.isFinite(lat) ? lat : BHATNI_DEFAULT_LAT, Number.isFinite(lng) ? lng : BHATNI_DEFAULT_LNG),
      bannerUrl,
      photoUrls,
      description: clampStr(description, 1000),
      openingTime,
      closingTime,
      isOpen: true,
      approvalStatus: 'pending',
      isFeatured: false,
      featuredOrder: 0,
    });

    sessionStorage.removeItem(PENDING_SHOP_KEY);
    setCreatedShopkeeperId(shopkeeperId);
    setAwaitingVerification(false);
    setSubmitted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (ownerName.trim().length < 2) return setError('Please enter owner full name.');
    if (shopName.trim().length < 2) return setError('Please enter shop name.');
    if (!isValidPhone(phone)) return setError('Please enter a valid 10–15 digit mobile number.');
    if (!isValidPhone(whatsapp)) return setError('Please enter a valid 10–15 digit WhatsApp number.');
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    if (!isValidPincode(pincode)) return setError('Please enter a valid 6-digit PIN code.');
    if (address.trim().length < 5) return setError('Please enter complete shop address.');

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return setError('Please provide valid latitude and longitude.');
    }

    if (!user) {
      if (password.length < 6) return setError('Password must be at least 6 characters.');
      if (password !== confirmPassword) return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await registerWithEmail(ownerName, email, phone, password);
      } else {
        await ensureUserProfile(activeUser, ownerName, phone);
      }

      if (!activeUser.emailVerified) {
        sessionStorage.setItem(PENDING_SHOP_KEY, JSON.stringify({ shopName, pincode, categoryId }));
        setAwaitingVerification(true);
        setSubmitting(false);
        return;
      }

      await uploadImagesAndCreateShop(activeUser.uid);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please log in first and then register your shop.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Email/Password registration is not enabled yet in Firebase Console. Click "Continue with Google" above to register right away.');
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVerified = async () => {
    setSubmitting(true);
    setError('');
    try {
      const refreshed = await reloadCurrentUser();
      if (!refreshed?.emailVerified) {
        setError(
          lang === 'hi'
            ? 'ईमेल अभी सत्यापित नहीं हुआ है। कृपया अपने इनबॉक्स में भेजे गए लिंक पर क्लिक करें।'
            : 'Email is not verified yet. Please click the verification link in your inbox first.'
        );
        return;
      }
      await uploadImagesAndCreateShop(refreshed.uid);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete shop submission.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="surface-3d rounded-3xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl icon-3d text-[#16A34A] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#142019]">
            {lang === 'hi' ? 'पंजीकरण सफलतापूर्वक सबमिट हुआ' : 'Registration Submitted'}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#14532D] leading-relaxed">
            {lang === 'hi' ? t('registerSuccessHi') : t('registerSuccess')}
          </p>
          <p className="mt-2 text-xs text-[#4B5B51]">
            Your shop registration has been submitted successfully. Your shop will appear publicly after admin approval.
          </p>
          {createdShopkeeperId && (
            <div className="mt-5 p-4 rounded-2xl bg-[#EEF5F0] border border-[#CFE0D4] flex flex-col items-center gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#4B5B51]">
                {lang === 'hi' ? 'आपकी Shopkeeper Unique ID' : 'Your Shopkeeper Unique ID'}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold text-xl tracking-wider text-[#14532D] bg-white px-4 py-1.5 rounded-xl border border-[#DCE5DE]">
                  {createdShopkeeperId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(createdShopkeeperId).then(
                      () =>
                        showToast(
                          lang === 'hi' ? 'Unique ID कॉपी हो गई!' : 'Unique ID copied!',
                          'success'
                        ),
                      () => {}
                    );
                  }}
                  aria-label={lang === 'hi' ? 'ID कॉपी करें' : 'Copy Unique ID'}
                  className="btn-3d-soft p-2.5 rounded-xl cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#14532D]" />
                </button>
              </div>
              <div className="text-[11px] text-[#4B5B51]">
                {lang === 'hi'
                  ? 'कृपया इस ID को सुरक्षित रखें, यह आपके डैशबोर्ड पर भी दिखेगी।'
                  : 'Save this ID for quick support. It is also visible on your dashboard.'}
              </div>
            </div>
          )}
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#14532D]">
            {lang === 'hi'
              ? '🎉 आपको 3 महीने (90 दिन) की मुफ़्त वैलिडिटी मिल गई है!'
              : '3-month (90 days) free validity has been activated on your shop!'}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/dashboard"
              className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              {t('navDashboard')}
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

  if (awaitingVerification) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="surface-3d rounded-3xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl icon-3d text-amber-700 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#142019]">
            {lang === 'hi' ? 'अपना ईमेल सत्यापित करें' : 'Verify Your Email'}
          </h1>
          <p className="mt-2 text-sm text-[#4B5B51]">
            {lang === 'hi'
              ? `हमने ${email} पर सत्यापन लिंक भेजा है। लिंक खोलकर नीचे बटन दबाएं ताकि आपकी दुकान सुरक्षित रूप से सबमिट हो सके।`
              : `We sent a verification link to ${email}. Click the link in your inbox, then press the button below to submit your shop securely.`}
          </p>
          {error && <p className="mt-3 text-xs text-red-700">{error}</p>}
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmVerified}
              className="btn-3d-primary w-full min-h-[46px] rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? t('loading') : lang === 'hi' ? 'सत्यापित किया — दुकान सबमिट करें' : 'I Have Verified — Submit Shop'}
            </button>
            <button
              type="button"
              onClick={() =>
                resendVerification()
                  .then(() => showToast('Verification email sent.', 'success'))
                  .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to send verification email.', 'error'))
              }
              className="btn-3d-soft w-full min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer"
            >
              {lang === 'hi' ? 'लिंक पुनः भेजें' : 'Resend Verification Email'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#142019]">
          {t('forShopkeepersBtn')}
        </h1>
        <p className="mt-2 text-sm text-[#4F5F55]">
          {lang === 'hi'
            ? 'सभी आवश्यक जानकारी भरें। एडमिन स्वीकृति के बाद आपकी दुकान भटनी बाजार पर दिखाई देगी।'
            : 'Fill in your shop details below. Your shop will go live after administrator approval.'}
        </p>
        <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FEF9C3] border border-[#FACC15] text-xs font-bold text-[#14532D]">
          {lang === 'hi'
            ? 'नए दुकानदार के लिए 3 महीने (90 दिन) बिल्कुल फ्री वैलिडिटी'
            : 'New shopkeepers get 3 months (90 days) free validity'}
        </div>
      </div>

      {!user && (
        <div className="mb-6 p-5 rounded-2xl bg-[#EEF5F0] border border-[#CFE0D4] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-lg">
            <h2 className="font-display font-semibold text-base text-[#14532D]">
              {lang === 'hi' ? 'Google से आसान दुकानदार लॉगिन' : 'Quick Shopkeeper Login with Google'}
            </h2>
            <p className="mt-0.5 text-sm text-[#4B5B51]">
              {lang === 'hi'
                ? 'तेज़ पंजीकरण के लिए Google खाते से जुड़ें — पासवर्ड बनाने की ज़रूरत नहीं और ईमेल तुरंत सत्यापित।'
                : 'Connect with Google for instant email verification and faster shop registration.'}
            </p>
          </div>
          <div className="sm:w-64 shrink-0">
            <GoogleButton
              onClick={handleGoogleConnect}
              loading={googleBusy}
              label={lang === 'hi' ? 'Google से जारी रखें' : 'Continue with Google'}
            />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="surface-3d rounded-3xl p-6 sm:p-8 space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={lang === 'hi' ? 'मालिक का पूरा नाम *' : 'Owner Full Name *'}>
            <input required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} maxLength={80} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'दुकान का नाम *' : 'Shop Name *'}>
            <input required value={shopName} onChange={(e) => setShopName(e.target.value)} maxLength={100} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'मोबाइल नंबर *' : 'Mobile Number *'}>
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} placeholder="9876543210" className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'व्हाट्सएप नंबर *' : 'WhatsApp Number *'}>
            <input required type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={15} placeholder="9876543210" className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'ईमेल पता *' : 'Email Address *'}>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={Boolean(user?.email)} className={`${INPUT_CLS} ${user?.email ? 'bg-[#F5F7F5]' : ''}`} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={lang === 'hi' ? 'दुकान की श्रेणी चुनें *' : 'Choose Shop Category *'}>
              <CategoryPicker
                categories={categories}
                value={categoryId}
                onChange={setCategoryId}
                lang={lang}
              />
            </Field>
          </div>

          {!user && (
            <>
              <Field label={lang === 'hi' ? 'पासवर्ड *' : 'Password *'}>
                <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT_CLS} />
              </Field>
              <Field label={lang === 'hi' ? 'पासवर्ड की पुष्टि करें *' : 'Confirm Password *'}>
                <input required type="password" minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={INPUT_CLS} />
              </Field>
            </>
          )}
        </div>

        <Field label={lang === 'hi' ? 'दुकान का पूरा पता *' : 'Complete Shop Address *'}>
          <input required value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} placeholder={lang === 'hi' ? 'स्टेशन रोड, मुख्य बाजार' : 'Station Road, Main Market'} className={INPUT_CLS} />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label={lang === 'hi' ? 'गाँव / कस्बा *' : 'Village / Town *'}>
            <input required value={village} onChange={(e) => setVillage(e.target.value)} maxLength={80} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'जिला *' : 'District *'}>
            <input required value={district} onChange={(e) => setDistrict(e.target.value)} maxLength={80} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'राज्य *' : 'State *'}>
            <input required value={stateName} onChange={(e) => setStateName(e.target.value)} maxLength={80} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'पिन कोड *' : 'PIN Code *'}>
            <input required inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} className={`${INPUT_CLS} tabular-nums`} />
          </Field>
        </div>

        {/* GPS Location */}
        <div className="p-4 rounded-2xl bg-[#F5F7F5] border border-[#E2E8E3]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <span className="text-sm font-semibold text-[#142019]">
              {lang === 'hi' ? 'Google Maps लोकेशन (Latitude / Longitude)' : 'Google Maps Coordinates (Latitude / Longitude)'}
            </span>
            <button
              type="button"
              onClick={captureGps}
              disabled={locating}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#FACC15]" />
              {locating ? t('locating') : lang === 'hi' ? 'वर्तमान GPS लोकेशन लें' : 'Use Current GPS'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="Latitude" className={`${INPUT_CLS} bg-white tabular-nums`} />
            <input required type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="Longitude" className={`${INPUT_CLS} bg-white tabular-nums`} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={lang === 'hi' ? 'खुलने का समय *' : 'Opening Time *'}>
            <input required type="time" value={openingTime} onChange={(e) => setOpeningTime(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={lang === 'hi' ? 'बंद होने का समय *' : 'Closing Time *'}>
            <input required type="time" value={closingTime} onChange={(e) => setClosingTime(e.target.value)} className={INPUT_CLS} />
          </Field>
        </div>

        <Field label={lang === 'hi' ? 'दुकान का विवरण' : 'Shop Description'}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} className="w-full p-3 rounded-xl border border-[#E2E8E3] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]" />
        </Field>

        {/* Image Uploads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block p-4 rounded-2xl border border-dashed border-[#16A34A]/60 bg-[#F5F7F5] hover:bg-white transition-colors cursor-pointer">
            <div className="flex items-center gap-2 text-sm font-medium text-[#14532D]">
              <Upload className="w-4 h-4" />
              <span>{lang === 'hi' ? 'दुकान बैनर अपलोड करें' : 'Upload Shop Banner'}</span>
            </div>
            <p className="mt-1 text-xs text-[#4F5F55]">
              {bannerFile ? bannerFile.name : 'JPG, PNG or WebP (auto-compressed)'}
            </p>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setBannerFile(e.target.files?.[0] || null)} />
          </label>

          <label className="block p-4 rounded-2xl border border-dashed border-[#16A34A]/60 bg-[#F5F7F5] hover:bg-white transition-colors cursor-pointer">
            <div className="flex items-center gap-2 text-sm font-medium text-[#14532D]">
              <Upload className="w-4 h-4" />
              <span>{lang === 'hi' ? 'दुकान की फोटो (अधिकतम 6)' : 'Upload Shop Photos (up to 6)'}</span>
            </div>
            <p className="mt-1 text-xs text-[#4F5F55]">
              {photoFiles.length > 0 ? `${photoFiles.length} file(s) selected` : 'JPG, PNG or WebP (auto-compressed)'}
            </p>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setPhotoFiles(Array.from(e.target.files || []).slice(0, 6))}
            />
          </label>
        </div>

        {photoFiles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photoFiles.map((f, i) => (
              <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1.5 text-xs bg-[#F5F7F5] px-2.5 py-1 rounded-lg border border-[#E2E8E3]">
                <span className="truncate max-w-[160px]">{f.name}</span>
                <button type="button" onClick={() => setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i))}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-3d-primary w-full min-h-[48px] rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer"
        >
          {submitting ? t('loading') : t('forShopkeepersBtn')}
        </button>
      </form>
    </div>
  );
}

const INPUT_CLS =
  'w-full h-11 px-3 rounded-xl border border-[#E2E8E3] text-sm text-[#142019] focus:outline-none focus:ring-2 focus:ring-[#16A34A]';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#142019] mb-1.5">{label}</label>
      {children}
    </div>
  );
}
