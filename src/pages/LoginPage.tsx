import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Lock, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { usePageMeta } from '../lib/seo';
import { fetchMyShops } from '../lib/firestoreService';
import { GoogleButton } from '../components/GoogleButton';

export function LoginPage() {
  const { lang, t } = useLanguage();
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageMeta('Shopkeeper Login – Bhatni Bazar', 'Sign in easily with Google or email to manage your shop and products on Bhatni Bazar.');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busyEmail, setBusyEmail] = useState(false);
  const [busyGoogle, setBusyGoogle] = useState(false);
  const [error, setError] = useState('');

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return lang === 'hi'
        ? 'Google लॉगिन विंडो बंद कर दी गई। कृपया फिर से प्रयास करें।'
        : 'Google sign-in popup was closed. Please try again.';
    }
    if (code === 'auth/popup-blocked') {
      return lang === 'hi'
        ? 'ब्राउज़र ने पॉपअप रोक दिया। कृपया पॉपअप अनुमति देकर फिर से क्लिक करें।'
        : 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return lang === 'hi' ? 'गलत ईमेल या पासवर्ड।' : 'Invalid email or password.';
    }
    if (code === 'auth/operation-not-allowed') {
      return lang === 'hi'
        ? 'ईमेल/पासवर्ड लॉगिन अभी Firebase Console में चालू नहीं है। कृपया ऊपर Google बटन से तुरंत लॉगिन करें।'
        : 'Email/Password sign-in is not enabled yet in Firebase Console. Please use the Google button above.';
    }
    if (code === 'auth/too-many-requests') {
      return lang === 'hi' ? 'बहुत अधिक प्रयास। कृपया थोड़ी देर बाद कोशिश करें।' : 'Too many attempts. Please try again later.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return lang === 'hi'
        ? `यह डोमेन (${host}) अभी लॉगिन के लिए अधिकृत नहीं है। कृपया एडमिन को Firebase Authentication → Settings → Authorized domains में "${host}" जोड़ने के लिए कहें।`
        : `This domain (${host}) is not yet authorized for sign-in. Please ask the admin to add "${host}" in Firebase Authentication → Settings → Authorized domains.`;
    }
    return err instanceof Error ? err.message : 'Login failed.';
  };

  const routeAfterSignIn = async (uid: string) => {
    try {
      const myShops = await fetchMyShops(uid);
      if (myShops.length > 0) {
        showToast(lang === 'hi' ? 'स्वागत है! आपका डैशबोर्ड खुल रहा है।' : 'Welcome back! Opening your dashboard.', 'success');
        navigate('/dashboard');
      } else {
        showToast(
          lang === 'hi'
            ? 'Google लॉगिन सफल! अब अपनी दुकान की जानकारी जोड़ें।'
            : 'Signed in! Now complete your shop details.',
          'success'
        );
        navigate('/register');
      }
    } catch {
      navigate('/dashboard');
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusyGoogle(true);
    try {
      const loggedInUser = await loginWithGoogle();
      await routeAfterSignIn(loggedInUser.uid);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusyGoogle(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusyEmail(true);
    try {
      const loggedInUser = await loginWithEmail(email, password);
      await routeAfterSignIn(loggedInUser.uid);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusyEmail(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="surface-3d rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3 text-[#14532D] mb-5">
          <span className="w-11 h-11 rounded-xl badge-3d-brand text-[#FACC15] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </span>
          <div>
            <div className="font-display font-bold text-xl leading-tight">{t('brand')}</div>
            <div className="text-xs text-[#4B5B51]">
              {lang === 'hi' ? 'दुकानदार पोर्टल' : 'Shopkeeper Portal'}
            </div>
          </div>
        </div>

        <h1 className="font-display font-bold text-2xl text-[#142019]">
          {lang === 'hi' ? 'दुकानदार लॉगिन' : 'Shopkeeper Login'}
        </h1>
        <p className="mt-1.5 text-sm text-[#4B5B51]">
          {lang === 'hi'
            ? 'सिर्फ एक क्लिक में Google खाते से लॉगिन करें और अपनी दुकान व उत्पाद आसानी से प्रबंधित करें।'
            : 'Sign in with Google in one click to manage your shop profile and products effortlessly.'}
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
            {error}
          </div>
        )}

        {/* Primary 1-click Google Login for Shopkeepers */}
        <div className="mt-6 p-4 rounded-2xl bg-[#EEF5F0] border border-[#CFE0D4]">
          <GoogleButton
            onClick={handleGoogle}
            loading={busyGoogle}
            label={lang === 'hi' ? 'Google से तुरंत लॉगिन करें' : 'Continue with Google'}
          />
          <p className="mt-2.5 text-center text-xs text-[#4B5B51]">
            {lang === 'hi'
              ? 'नए और पुराने दोनों दुकानदारों के लिए सबसे आसान विकल्प (ईमेल तुरंत सत्यापित)।'
              : 'Fastest option for both new and returning shopkeepers (instant verification).'}
          </p>
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-[#4B5B51]">
          <span className="flex-1 h-px bg-[#DCE5DE]" />
          <span>{lang === 'hi' ? 'या ईमेल से' : 'OR WITH EMAIL'}</span>
          <span className="flex-1 h-px bg-[#DCE5DE]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#142019] mb-1">
              {lang === 'hi' ? 'ईमेल पता' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#4B5B51] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-3d w-full h-11 pl-10 pr-3 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#142019] mb-1">
              {lang === 'hi' ? 'पासवर्ड' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#4B5B51] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-3d w-full h-11 pl-10 pr-3 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="btn-3d-soft px-3 py-1.5 rounded-lg text-xs font-semibold">
              {lang === 'hi' ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
            </Link>
          </div>

          <button
            type="submit"
            disabled={busyEmail || busyGoogle}
            className="btn-3d-primary w-full min-h-[46px] rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer"
          >
            {busyEmail ? t('loading') : t('navLogin')}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DCE5DE] flex flex-col items-center gap-3">
          <div className="text-xs text-[#4B5B51]">
            {lang === 'hi' ? 'नई दुकान जोड़नी है?' : 'New shopkeeper?'}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 w-full">
            <Link
              to="/register"
              className="btn-3d-accent w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-center whitespace-nowrap"
            >
              {t('navRegisterShop')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
