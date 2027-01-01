import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileNav } from './components/MobileNav';
import { HomePage } from './pages/HomePage';
import { AllShopsPage } from './pages/AllShopsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { NearbyShopsPage } from './pages/NearbyShopsPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { ShopProfilePage } from './pages/ShopProfilePage';
import { ProductsPage } from './pages/ProductsPage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { RegisterShopPage } from './pages/RegisterShopPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProductFormPage } from './pages/ProductFormPage';
import { EditShopPage } from './pages/EditShopPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/StaticPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <ScrollToTop />
              <div className="min-h-screen flex flex-col text-[#142019]">
                <Header />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shops" element={<AllShopsPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/nearby" element={<NearbyShopsPage />} />
                    <Route path="/search" element={<SearchResultsPage />} />
                    <Route path="/shop/:slug" element={<ShopProfilePage />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/register" element={<RegisterShopPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/dashboard/products/new" element={<ProductFormPage />} />
                    <Route path="/dashboard/products/:productId/edit" element={<ProductFormPage />} />
                    <Route path="/dashboard/edit-shop" element={<EditShopPage />} />
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
                <Footer />
                <MobileNav />
              </div>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
