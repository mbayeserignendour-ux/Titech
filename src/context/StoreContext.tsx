import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { CartItem, Category, Product, StoreSettings, User } from '../types';

const FALLBACK_SETTINGS: StoreSettings = {
  storeName: 'TITECH',
  tagline: "L'excellence audiovisuelle à Thiès & partout au Sénégal",
  address: 'Cité Ouvrière, Thiès, Sénégal',
  phone: '+221 78 440 68 56',
  email: 'toubainnovtech@gmail.com',
  whatsappNumber: '221784406856',
  openingHours: 'Lun - Sam : 09h00 - 19h30',
  currency: 'FCFA',
  deliveryInfo:
    'Livraison le jour même à Thiès, 24h à Dakar et 48h dans toutes les régions du Sénégal.',
  shippingFees: {
    pickup_thies: 0,
    standard_thies: 2000,
    express_dakar: 4000,
    national_senegal: 6000,
  },
  paymentMethods: {
    cash_on_delivery: true,
    wave: true,
    orange_money: true,
    free_money: true,
  },
  socialLinks: {
    instagram: 'https://instagram.com/titech.sn',
    facebook: 'https://facebook.com/titech.sn',
    youtube: 'https://youtube.com/@titechsenegal',
    tiktok: 'https://tiktok.com/@titech.sn',
  },
  heroBanner: {
    eyebrow: 'Thiès · Sénégal — Équipement Audiovisuel Pro',
    title: 'Capturez chaque détail avec une précision studio.',
    subtitle:
      'Caméras cinéma, boîtiers plein format, micros broadcast, éclairage COB et sonorisation professionnelle disponibles à Thiès avec livraison nationale.',
    ctaLabel: 'Découvrir nos produits',
    imageUrl: '/src/assets/images/hero_titech_studio_1795859596134.jpg',
  },
  promoBanner: {
    enabled: true,
    text: 'Offre Studio 2026 : -10% sur votre première commande avec le code TITECH10 · Livraison gratuite dès 500 000 FCFA à Thiès & Dakar.',
  },
};

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  path: string;
  navigate: (to: string) => void;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  categories: Category[];
  refreshCategories: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  user: User | null;
  authToken: string | null;
  authLoading: boolean;
  loginWithCredentials: (email: string, password: string) => Promise<User>;
  registerCustomer: (payload: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    password: string;
  }) => Promise<User>;
  loginAdmin: (username: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
  setUserSession: (token: string, user: User) => void;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<boolean>;
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'titech_cart_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Auth token & user strictly held in React memory (never persisted in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const navigate = useCallback((to: string) => {
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, '', to);
    }
    setPath(to.split('?')[0] || '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = (await res.json()) as StoreSettings;
        setSettings(data);
      }
    } catch {
      // Keep fallback settings if offline
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = (await res.json()) as Category[];
        setCategories(data);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    refreshCategories();
  }, [refreshSettings, refreshCategories]);

  const loadWishlist = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/wishlist', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const items = (await res.json()) as Product[];
        setWishlistIds(items.map((p) => p.id));
      }
    } catch {
      // Ignore
    }
  }, []);

  const setUserSession = useCallback(
    (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);
      loadWishlist(token);
    },
    [loadWishlist]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string): Promise<User> => {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Connexion échouée.');
        setUserSession(data.token, data.user);
        return data.user as User;
      } finally {
        setAuthLoading(false);
      }
    },
    [setUserSession]
  );

  const registerCustomer = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      address: string;
      city: string;
      password: string;
    }): Promise<User> => {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Erreur d'inscription.");
        setUserSession(data.token, data.user);
        return data.user as User;
      } finally {
        setAuthLoading(false);
      }
    },
    [setUserSession]
  );

  const loginAdmin = useCallback(
    async (username: string, password: string): Promise<User> => {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Connexion admin refusée.');
        setUserSession(data.token, data.user);
        return data.user as User;
      } finally {
        setAuthLoading(false);
      }
    },
    [setUserSession]
  );

  const loginWithGoogle = useCallback(async (): Promise<User> => {
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Connexion Google échouée.');
      setUserSession(idToken, data.user);
      return data.user as User;
    } finally {
      setAuthLoading(false);
    }
  }, [setUserSession]);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setWishlistIds([]);
    try {
      await signOut(auth);
    } catch {
      // Ignore if not Firebase signed-in
    }
    showToast('Vous êtes déconnecté.', 'info');
  }, [showToast]);

  const toggleWishlist = useCallback(
    async (productId: number): Promise<boolean> => {
      if (!authToken) {
        showToast('Connectez-vous pour enregistrer vos favoris.', 'info');
        navigate('/compte');
        return false;
      }
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Erreur favoris.', 'error');
        return false;
      }
      if (data.saved) {
        setWishlistIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
        showToast('Ajouté à vos favoris.');
      } else {
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        showToast('Retiré de vos favoris.', 'info');
      }
      return Boolean(data.saved);
    },
    [authToken, navigate, showToast]
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = true) => {
      if (product.stock <= 0) {
        showToast('Ce produit est actuellement en rupture de stock.', 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.product.id === product.id ? { ...item, quantity: nextQty } : item
          );
        }
        return [
          ...prev,
          { product, quantity: Math.min(product.stock, Math.max(1, quantity)) },
        ];
      });
      if (openDrawer) setCartDrawerOpen(true);
      showToast(`${product.name} ajouté au panier.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(i.product.stock || 50, quantity) }
          : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    path,
    navigate,
    settings,
    refreshSettings,
    categories,
    refreshCategories,
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    user,
    authToken,
    authLoading,
    loginWithCredentials,
    registerCustomer,
    loginAdmin,
    loginWithGoogle,
    logout,
    setUserSession,
    wishlistIds,
    toggleWishlist,
    toasts,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
