import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Heart,
  LogOut,
  Package,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import type { Order, Product } from '../types';
import {
  formatDateFr,
  formatFCFA,
  ORDER_STATUS_META,
} from '../utils/format';
import { downloadInvoicePdf } from '../utils/invoicePdf';

interface AccountPageProps {
  initialTab?: 'profile' | 'orders' | 'wishlist';
}

export const AccountPage: React.FC<AccountPageProps> = ({
  initialTab = 'profile',
}) => {
  const {
    user,
    authToken,
    authLoading,
    loginWithCredentials,
    registerCustomer,
    loginWithGoogle,
    logout,
    setUserSession,
    settings,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCity, setRegCity] = useState('Thiès');
  const [regPassword, setRegPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist'>(
    initialTab
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: 'Thiès',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || 'Thiès',
      });
    }
  }, [user]);

  useEffect(() => {
    if (!authToken) return;
    fetch('/api/my-orders', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setOrders(data);
      })
      .catch(() => {});

    fetch('/api/wishlist', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setWishlist(data);
      })
      .catch(() => {});
  }, [authToken]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await loginWithCredentials(loginEmail, loginPassword);
      showToast('Connexion réussie.');
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await registerCustomer({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        address: regAddress,
        city: regCity,
        password: regPassword,
      });
      showToast('Bienvenue chez TITECH ! Votre compte est actif.');
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await loginWithGoogle();
      showToast('Connecté avec Google.');
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      setUserSession(authToken, data.user);
      showToast('Profil mis à jour.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="text-center">
            <h1 className="font-display font-bold text-2xl text-[#121C26]">
              {authMode === 'login' ? 'Connexion client' : 'Créer un compte'}
            </h1>
            <p className="text-sm text-[#364A5F]/70 mt-1">
              Suivez vos commandes, factures PDF et favoris TITECH.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#F3F7FA] rounded-lg border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authMode === 'login'
                  ? 'bg-white text-[#121C26] shadow-sm'
                  : 'text-[#364A5F]'
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authMode === 'register'
                  ? 'bg-white text-[#121C26] shadow-sm'
                  : 'text-[#364A5F]'
              }`}
            >
              Créer un compte
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  Adresse e-mail
                </label>
                <input
                  required
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  Mot de passe
                </label>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
              >
                {authLoading ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  Nom complet *
                </label>
                <input
                  required
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  E-mail *
                </label>
                <input
                  required
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+221 77..."
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  Adresse
                </label>
                <input
                  type="text"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                  Mot de passe (8 caractères min.) *
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold hover:bg-[#121C26] transition-colors"
              >
                {authLoading ? 'Création...' : 'Créer mon compte'}
              </button>
            </form>
          )}

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-[#364A5F]/60">ou</span>
            </div>
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleSignIn}
            className="w-full h-11 rounded-lg border border-[#E5E7EB] bg-white text-sm font-semibold text-[#121C26] hover:bg-[#F3F7FA] transition-colors"
          >
            Continuer avec Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#121C26]">
            Bonjour, {user.fullName}
          </h1>
          <p className="text-sm text-[#364A5F]/70 mt-0.5">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Espace Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#121C26] inline-flex items-center gap-1.5 hover:bg-[#F3F7FA]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#F3F7FA] rounded-lg border border-[#E5E7EB]">
        {[
          { id: 'profile', label: 'Mon profil', icon: UserIcon },
          {
            id: 'orders',
            label: `Mes commandes (${orders.length})`,
            icon: Package,
          },
          {
            id: 'wishlist',
            label: `Favoris (${wishlist.length})`,
            icon: Heart,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setActiveTab(tab.id as 'profile' | 'orders' | 'wishlist')
            }
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md inline-flex items-center gap-2 transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-[#121C26] shadow-sm'
                : 'text-[#364A5F] hover:text-[#121C26]'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display font-semibold text-lg text-[#121C26]">
            Informations personnelles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Nom complet
              </label>
              <input
                required
                type="text"
                value={profileForm.fullName}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, fullName: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Téléphone
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, phone: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Ville
              </label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, city: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Adresse de livraison
              </label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, address: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
          >
            {savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </button>
        </form>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-10 text-center">
              <p className="font-display font-semibold text-[#121C26] mb-2">
                Aucune commande passée pour l’instant
              </p>
              <button
                type="button"
                onClick={() => navigate('/catalogue')}
                className="mt-2 px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold"
              >
                Découvrir le catalogue
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F3F7FA]">
                  <div>
                    <p className="font-mono font-bold text-base text-[#121C26]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#364A5F]/65 mt-0.5 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#0A91B1]" />
                      <span>
                        Passée le {formatDateFr(order.createdAt)} · Statut :{' '}
                        {ORDER_STATUS_META[order.status]?.label || order.status}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-base text-[#121C26] tabular-nums">
                      {formatFCFA(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadInvoicePdf(order, settings)}
                      className="px-3.5 py-2 rounded-lg bg-[#F3F7FA] text-[#121C26] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#121C26] hover:text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Facture PDF</span>
                    </button>
                  </div>
                </div>
                {order.items && (
                  <div className="text-xs text-[#364A5F]/80 space-y-1">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>
                          {item.quantity} × {item.productName}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatFCFA(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div>
          {wishlist.length === 0 ? (
            <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-10 text-center">
              <p className="font-display font-semibold text-[#121C26] mb-2">
                Votre liste de favoris est vide
              </p>
              <button
                type="button"
                onClick={() => navigate('/catalogue')}
                className="mt-2 px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold"
              >
                Explorer les produits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {wishlist.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
