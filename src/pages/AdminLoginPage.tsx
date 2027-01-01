import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { usePageMeta } from '../lib/seo';

export function AdminLoginPage() {
  const { lang, t } = useLanguage();
  const { loginWithGoogle, loginWithEmail, isStaffPanel, user } = useAuth();
  const navigate = useNavigate();

  usePageMeta('Admin & Staff Login – Bhatni Bazar', 'Login for Admin, Manager, Branch Manager, and Area Manager accounts.');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && isStaffPanel) {
      navigate('/admin', { replace: true });
    }
  }, [user, isStaffPanel, navigate]);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      const u = await loginWithGoogle();
      if (!u.emailVerified) {
        setError('Administrator email must be verified.');
        return;
      }
      navigate('/admin');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(
          lang === 'hi'
            ? `यह डोमेन (${host}) अभी लॉगिन के लिए अधिकृत नहीं है। Firebase Console → Authentication → Settings → Authorized domains में "${host}" जोड़ें।`
            : `This domain (${host}) is not authorized yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setError(err instanceof Error ? err.message : 'Admin login failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await loginWithEmail(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="surface-3d rounded-3xl p-8">
        <div className="w-12 h-12 rounded-2xl badge-3d-brand text-[#FACC15] flex items-center justify-center mb-4">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="font-display font-bold text-2xl text-[#142019]">
          {lang === 'hi' ? 'एडमिन व स्टाफ लॉगिन' : 'Admin & Staff Login'}
        </h1>
        <p className="mt-1.5 text-sm text-[#4B5B51]">
          {lang === 'hi'
            ? 'केवल अधिकृत Admin, Manager, Branch Manager और Area Manager खातों के लिए सुरक्षित लॉगिन।'
            : 'Secure access for authorized Admins, Managers, Branch Managers, and Area Managers only.'}
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="btn-3d-primary mt-5 w-full min-h-[46px] rounded-xl font-semibold text-sm cursor-pointer disabled:opacity-60"
        >
          {lang === 'hi' ? 'Google से एडमिन लॉगिन' : 'Sign in with Google'}
        </button>

        <form onSubmit={handleEmail} className="mt-5 pt-5 border-t border-[#DCE5DE] space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Admin email" className="input-3d w-full h-11 px-3 rounded-xl text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="input-3d w-full h-11 px-3 rounded-xl text-sm" />
          <button type="submit" disabled={busy} className="btn-3d-soft w-full min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60">
            {busy ? t('loading') : t('navLogin')}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DCE5DE] flex flex-wrap gap-2.5 justify-center">
          <Link to="/login" className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs font-semibold">
            {lang === 'hi' ? 'दुकानदार लॉगिन' : 'Shopkeeper Login'}
          </Link>
          <Link to="/" className="btn-3d-soft px-3.5 py-2 rounded-xl text-xs font-semibold">
            {t('navHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}
