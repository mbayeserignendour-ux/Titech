/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

const AppRouter: React.FC = () => {
  const { path, navigate } = useStore();

  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <>
        <AdminDashboardPage />
        <ToastContainer />
      </>
    );
  }

  let content: React.ReactNode;
  if (path === '/' || path === '') {
    content = <HomePage />;
  } else if (path === '/catalogue') {
    content = <CatalogPage mode="catalog" />;
  } else if (path === '/categories') {
    content = <CatalogPage mode="categories" />;
  } else if (path === '/promotions') {
    content = <CatalogPage mode="promotions" />;
  } else if (path.startsWith('/categorie/')) {
    const slug = decodeURIComponent(path.replace('/categorie/', ''));
    content = <CatalogPage mode="category" categorySlug={slug} />;
  } else if (path.startsWith('/produit/')) {
    const slug = decodeURIComponent(path.replace('/produit/', ''));
    content = <ProductDetailPage slug={slug} />;
  } else if (path === '/commande' || path === '/panier') {
    content = <CheckoutPage />;
  } else if (path === '/suivi') {
    content = <TrackOrderPage />;
  } else if (path === '/compte') {
    content = <AccountPage initialTab="profile" />;
  } else if (path === '/favoris') {
    content = <AccountPage initialTab="wishlist" />;
  } else if (path === '/a-propos') {
    content = <InfoPage page="about" />;
  } else if (path === '/contact') {
    content = <InfoPage page="contact" />;
  } else {
    content = (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <p className="font-mono text-sm font-bold text-[#0A91B1]">404</p>
        <h1 className="font-display font-bold text-3xl text-[#121C26]">
          Page introuvable
        </h1>
        <p className="text-sm text-[#364A5F]">
          La page demandée n’existe pas ou a été déplacée.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
        >
          Retour à l’accueil
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#121C26]">
      <Header />
      <main className="flex-1">{content}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppButton />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
