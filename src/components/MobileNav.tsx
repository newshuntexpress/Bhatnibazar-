import { Link, useLocation } from 'react-router-dom';
import { Home, Store, MapPin, LayoutGrid, User } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export function MobileNav() {
  const { t } = useLanguage();
  const { user, isStaffPanel } = useAuth();
  const { pathname } = useLocation();

  const items = [
    { to: '/', label: t('navHome'), Icon: Home },
    { to: '/shops', label: t('navShops'), Icon: Store },
    { to: '/nearby', label: t('navNearby'), Icon: MapPin },
    { to: '/categories', label: t('navCategories'), Icon: LayoutGrid },
    {
      to: user ? (isStaffPanel ? '/admin' : '/dashboard') : '/login',
      label: user ? t('navDashboard') : t('navAccount'),
      Icon: User,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe mobilenav-3d"
    >
      <div className="grid grid-cols-5 h-full">
        {items.map(({ to, label, Icon }) => {
          const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center min-h-[44px] m-1 rounded-xl text-[10px] font-semibold transition-all ${
                active ? 'btn-3d-mini-active text-[#14532D]' : 'text-[#4B5B51]'
              }`}
            >
              <Icon className="w-4.5 h-4.5 mb-0.5" strokeWidth={active ? 2.4 : 1.8} />
              <span className="truncate max-w-[66px]">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
