import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { usePageMeta } from '../lib/seo';

export function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  usePageMeta('Forgot Password – Bhatni Bazar', 'Reset your shopkeeper password securely via email.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="surface-3d rounded-3xl p-6 sm:p-8">
        <h1 className="font-display font-bold text-2xl text-[#142019]">
          {lang === 'hi' ? 'पासवर्ड रीसेट करें' : 'Reset Password'}
        </h1>
        <p className="mt-1.5 text-sm text-[#4F5F55]">
          {lang === 'hi'
            ? 'अपना पंजीकृत ईमेल पता दर्ज करें। हम आपको रीसेट लिंक भेजेंगे।'
            : 'Enter your registered email address to receive a password reset link.'}
        </p>

        {sent ? (
          <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#16A34A]" />
            <div>
              {lang === 'hi'
                ? 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।'
                : 'A password reset link has been sent to your email address.'}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
                {error}
              </div>
            )}
            <div className="relative">
              <Mail className="w-4 h-4 text-[#4F5F55] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#E2E8E3] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn-3d-primary w-full min-h-[46px] rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer"
            >
              {busy
                ? lang === 'hi'
                  ? 'भेज रहे हैं...'
                  : 'Sending...'
                : lang === 'hi'
                ? 'रीसेट लिंक भेजें'
                : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="btn-3d-soft inline-block px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold">
            {lang === 'hi' ? 'लॉगिन पर वापस जाएं' : 'Back to Login'}
          </Link>
        </div>
      </div>
    </div>
  );
}
