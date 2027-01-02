import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Info,
  LayoutGrid,
  LogIn,
  Mail,
  MapPin,
  Package,
  Shield,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { fetchMyShops } from '../lib/firestoreService';
import { GoogleButton } from './GoogleButton';

export function Footer() {
  const { user, isStaffPanel, loginWithGoogle } = useAuth();
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleShopkeeperGoogle = async () => {
    setGoogleBusy(true);
    try {
      const loggedIn = await loginWithGoogle();
      const myShops = await fetchMyShops(loggedIn.uid).catch(() => []);
      if (myShops.length > 0) {
        showToast(lang === 'hi' ? 'स्वागत है! डैशबोर्ड खुल रहा है।' : 'Welcome back! Opening your dashboard.', 'success');
        navigate('/dashboard');
      } else {
        showToast(lang === 'hi' ? 'Google लॉगिन सफल! अब अपनी दुकान जोड़ें।' : 'Signed in with Google! Now add your shop.', 'success');
        navigate('/register');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        showToast(lang === 'hi' ? 'लॉगिन विंडो बंद की गई।' : 'Sign-in popup closed.', 'info');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        showToast(
          lang === 'hi'
            ? `डोमेन "${host}" Firebase Authorized domains में जुड़ा नहीं है।`
            : `Domain "${host}" is not added to Firebase Authorized domains yet.`,
          'error'
        );
      } else {
        showToast(err instanceof Error ? err.message : 'Google login failed.', 'error');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <footer className="bg-gradient-to-b from-[#0F4C5C] via-[#0B3954] to-[#082F49] text-white mt-16 pb-24 md:pb-10 border-t border-[#7DD3FC]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-white/15">
          {/* Brand Summary */}
          <div className="lg:col-span-7 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-display font-bold text-xl text-white"
            >
              <span className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#082F49] flex items-center justify-center shadow-[0_3px_0_#b88606]">
                <Store className="w-5 h-5" />
              </span>
              <span>{t('brand')}</span>
            </Link>
            <p className="text-sm text-white/85 max-w-lg leading-relaxed">
              {t('tagline')} — {t('heroSubtitle')}
            </p>
            <p className="text-xs text-white/75 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>
                {lang === 'hi'
                  ? 'भटनी, जिला देवरिया, उत्तर प्रदेश – 274701'
                  : 'Bhatni, District Deoria, Uttar Pradesh – 274701'}
              </span>
            </p>
          </div>

          {/* Marketplace Quick 3D Buttons */}
          <div className="lg:col-span-5">
            <h3 className="text-xs uppercase tracking-wider font-bold text-[#FACC15] mb-3.5">
              {lang === 'hi' ? 'मार्केटप्लेस' : 'Explore Market'}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/shops"
                className="btn-3d-footer px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Store className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{t('navShops')}</span>
              </Link>
              <Link
                to="/categories"
                className="btn-3d-footer px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{t('navCategories')}</span>
              </Link>
              <Link
                to="/nearby"
                className="btn-3d-footer px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{t('navNearby')}</span>
              </Link>
              <Link
                to="/products"
                className="btn-3d-footer px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Package className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{t('navProducts')}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar: Information & Portals */}
        <div className="pt-6 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 pb-5 border-b border-white/10">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Link
              to="/about"
              className="btn-3d-footer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>{t('footerAbout')}</span>
            </Link>
            <Link
              to="/contact"
              className="btn-3d-footer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>{t('footerContact')}</span>
            </Link>
            <Link
              to="/privacy"
              className="btn-3d-footer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>{t('footerPrivacy')}</span>
            </Link>
            <Link
              to="/terms"
              className="btn-3d-footer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>{t('footerTerms')}</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <Link
              to="/login"
              className="btn-3d-fresh px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>{t('footerMerchant')}</span>
            </Link>
            {user && isStaffPanel && (
              <Link
                to="/admin"
                className="btn-3d-accent px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>{t('footerAdmin')}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row items-center sm:items-center justify-between gap-2 text-xs text-white/75">
          <span>{t('footerCopy')}</span>
          <span>आपका बाजार, आपकी पहचान!</span>
        </div>

        {/* Shopkeeper CTA Strip with 1-click Google Login (shifted below copyright) */}
        <div className="mt-6 bg-gradient-to-tr from-[#082F49] via-[#0F4C5C] to-[#1E3A5F] border border-[#7DD3FC]/25 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_14px_34px_-12px_rgba(8,47,73,0.5)] rounded-3xl text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#FFFDF5] text-balance drop-shadow-sm">
              {t('forShopkeepersTitle')}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#E0F2FE] leading-relaxed">
              {t('forShopkeepersDesc')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 lg:min-w-[360px]">
            {!user ? (
              <div className="sm:w-60">
                <GoogleButton
                  onClick={handleShopkeeperGoogle}
                  loading={googleBusy}
                  label={lang === 'hi' ? 'Google से दुकानदार लॉगिन' : 'Shopkeeper Google Login'}
                />
              </div>
            ) : (
              <Link
                to="/dashboard"
                className="btn-3d-accent px-5 py-3 rounded-xl font-bold text-sm text-center whitespace-nowrap"
              >
                {t('navDashboard')}
              </Link>
            )}
            <Link
              to="/register"
              className="btn-3d-accent px-5 py-3 rounded-xl font-bold text-sm text-center whitespace-nowrap"
            >
              {t('forShopkeepersBtn')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
