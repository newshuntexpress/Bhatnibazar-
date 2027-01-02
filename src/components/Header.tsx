import { Link, useLocation } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export function Header() {
  const { lang, setLang, t } = useLanguage();
  const { user, isStaffPanel } = useAuth();
  const location = useLocation();

  const navItems = [
    { to: '/', label: t('navHome') },
    { to: '/shops', label: t('navShops') },
    { to: '/categories', label: t('navCategories') },
    { to: '/nearby', label: t('navNearby') },
  ];

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <header className="sticky top-0 z-40 h-14 md:h-16 lg:h-[72px] xl:h-20 header-3d">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single-line Brand wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#082F49] font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg badge-3d-brand text-[#FACC15] flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </span>
          <span className="text-xl sm:text-2xl md:text-3xl lg:text-[40px] xl:text-[52px] leading-none">{t('brand')}</span>
        </Link>

        {/* Zone 2: 4 single-line clean navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(item.to)
                  ? 'border-[#16A34A] text-[#14532D]'
                  : 'border-transparent text-[#4B5B51] hover:text-[#14532D]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Tactile 3D Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center p-0.5 rounded-lg bg-[#EEF3EF] border border-[#D4DFD7] shadow-inner"
          >
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'hi'
                  ? 'btn-3d-mini-active'
                  : 'text-[#4B5B51] hover:text-[#14532D]'
              }`}
            >
              हिं
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'btn-3d-mini-active'
                  : 'text-[#4B5B51] hover:text-[#14532D]'
              }`}
            >
              EN
            </button>
          </div>

          <Link
            to={user ? (isStaffPanel ? '/admin' : '/dashboard') : '/login'}
            className="btn-3d-primary px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {user ? (isStaffPanel ? t('navAdmin') : t('navDashboard')) : t('navLogin')}
          </Link>
        </div>
      </div>
    </header>
  );
}
