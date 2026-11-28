import React, { useState } from 'react';
import {
  Heart,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TitechLogo } from './TitechLogo';

export const Header: React.FC = () => {
  const {
    path,
    navigate,
    settings,
    cartCount,
    setCartDrawerOpen,
    user,
    wishlistIds,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileMenuOpen(false);
    navigate(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue');
  };

  return (
    <>
      {/* Non-sticky Top Info Bar (Store coordinates & opening hours) */}
      <div className="no-print bg-[#121C26] text-white/85 text-xs border-b border-[#253445]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0 truncate">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-[#17C6EA] shrink-0" />
              <span>{settings.address}</span>
            </span>
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="hidden sm:inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#17C6EA] shrink-0" />
              <span className="tabular-nums">{settings.phone}</span>
            </a>
            <span className="hidden lg:inline text-white/60 whitespace-nowrap">
              {settings.openingHours}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {settings.promoBanner?.enabled && !promoDismissed && (
              <div className="hidden md:flex items-center gap-2 text-white/90">
                <span className="truncate max-w-md">{settings.promoBanner.text}</span>
                <button
                  type="button"
                  onClick={() => setPromoDismissed(true)}
                  aria-label="Fermer l'annonce"
                  className="text-white/50 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate('/suivi')}
              className="text-white/80 hover:text-[#17C6EA] whitespace-nowrap transition-colors"
            >
              Suivi commande
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Header (Compact 64px height) */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu de navigation"
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#121C26] hover:bg-[#F3F7FA]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="focus:outline-none"
            >
              <TitechLogo variant="dark" size="md" />
            </button>
          </div>

          {/* Primary Nav Links */}
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#364A5F]"
          >
            {[
              { label: 'Catalogue', to: '/catalogue' },
              { label: 'Catégories', to: '/categories' },
              { label: 'Promotions', to: '/promotions' },
              { label: 'À propos', to: '/a-propos' },
              { label: 'Contact', to: '/contact' },
            ].map((item) => {
              const active = path === item.to;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#0A91B1] border-[#17C6EA] font-semibold'
                      : 'border-transparent hover:text-[#121C26] hover:border-[#17C6EA]/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Search Bar + Account + Cart */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 lg:flex-initial justify-end">
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center relative w-56 xl:w-64"
            >
              <Search className="w-4 h-4 text-[#364A5F]/60 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un équipement..."
                aria-label="Rechercher un produit"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F3F7FA] border border-transparent focus:border-[#17C6EA] focus:bg-white text-sm text-[#121C26] placeholder:text-[#364A5F]/55 outline-none transition-colors"
              />
            </form>

            <button
              type="button"
              onClick={() => navigate('/favoris')}
              aria-label="Mes favoris"
              className="relative w-10 h-10 rounded-lg flex items-center justify-center text-[#121C26] hover:bg-[#F3F7FA] transition-colors shrink-0"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#17C6EA] text-[#121C26] text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/compte')}
              aria-label="Mon compte client"
              className="inline-flex items-center gap-2 h-10 px-2.5 rounded-lg text-sm font-medium text-[#121C26] hover:bg-[#F3F7FA] transition-colors shrink-0"
            >
              <UserIcon className="w-5 h-5" />
              <span className="hidden xl:inline max-w-[110px] truncate">
                {user ? user.fullName.split(' ')[0] : 'Compte'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Ouvrir le panier"
              className="relative inline-flex items-center gap-2 h-10 px-3.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Panier</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/15 tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-4 space-y-4">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <Search className="w-4 h-4 text-[#364A5F]/60 absolute left-3" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher caméra, micro, objectif..."
                className="w-full h-11 pl-9 pr-4 rounded-lg bg-[#F3F7FA] text-sm text-[#121C26] outline-none"
              />
            </form>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              {[
                { label: 'Accueil', to: '/' },
                { label: 'Catalogue', to: '/catalogue' },
                { label: 'Catégories (14)', to: '/categories' },
                { label: 'Promotions', to: '/promotions' },
                { label: 'Suivi commande', to: '/suivi' },
                { label: 'Mon compte', to: '/compte' },
                { label: 'Favoris', to: '/favoris' },
                { label: 'Contact', to: '/contact' },
              ].map((link) => (
                <button
                  key={link.to}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(link.to);
                  }}
                  className="text-left px-3 py-2.5 rounded-lg bg-[#F3F7FA] text-[#121C26] hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>
    </>
  );
};
