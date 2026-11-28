import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Camera,
  Edit3,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { TitechLogo } from '../../components/TitechLogo';
import { useStore } from '../../context/StoreContext';
import type {
  AdminStats,
  Category,
  CommunityPost,
  Order,
  Product,
  StoreSettings,
} from '../../types';
import { formatDateFr, formatFCFA, ORDER_STATUS_META } from '../../utils/format';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductsTab } from './AdminProductsTab';

interface CustomerRow {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  isActive: boolean;
  createdAt: string;
  ordersCount: number;
  totalSpent: number;
}

interface PromoRow {
  id: number;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  isActive: boolean;
}

type AdminSection =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'customers'
  | 'categories'
  | 'promos'
  | 'community'
  | 'content'
  | 'settings';

const AdminWorkspace: React.FC = () => {
  const {
    authToken,
    user,
    logout,
    navigate,
    settings,
    refreshSettings,
    refreshCategories,
    showToast,
  } = useStore();

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [communityList, setCommunityList] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [communityForm, setCommunityForm] = useState({
    customerName: '',
    customerRole: '',
    city: 'Thiès',
    caption: '',
    imageUrl: '',
    productId: '',
  });

  // Customers state
  const [customerSearch, setCustomerSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<CustomerRow | null>(
    null
  );
  const [customerOrdersModal, setCustomerOrdersModal] = useState<{
    customer: CustomerRow;
    orders: Order[];
  } | null>(null);

  // Categories state
  const [catForm, setCatForm] = useState({
    id: 0,
    name: '',
    description: '',
    imageUrl: '',
    iconKey: 'camera',
    sortOrder: '0',
    isActive: true,
  });

  // Promos state
  const [promoForm, setPromoForm] = useState({
    code: '',
    discountPercent: '10',
    minOrderAmount: '50000',
  });

  // Content & Settings form
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadAllAdminData = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    const headers = { Authorization: `Bearer ${authToken}` };
    try {
      const [sRes, pRes, oRes, cRes, catRes, prRes, commRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/products', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/customers', { headers }),
        fetch('/api/admin/categories', { headers }),
        fetch('/api/admin/promos', { headers }),
        fetch('/api/admin/community', { headers }),
      ]);
      if (sRes.ok) setStats(await sRes.json());
      if (pRes.ok) setProducts(await pRes.json());
      if (oRes.ok) setOrders(await oRes.json());
      if (cRes.ok) setCustomers(await cRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (prRes.ok) setPromos(await prRes.json());
      if (commRes.ok) setCommunityList(await commRes.json());
    } catch {
      showToast('Erreur de chargement des données admin.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authToken, showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !authToken) return;
    const fd = new FormData();
    fd.append('images', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: fd,
    });
    const data = await res.json();
    if (res.ok && data.urls?.[0]) {
      setSettingsForm((prev) => ({
        ...prev,
        heroBanner: { ...prev.heroBanner, imageUrl: data.urls[0] },
      }));
      showToast('Image bannière importée.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(settingsForm),
      });
      if (!res.ok) throw new Error('Erreur');
      await refreshSettings();
      showToast('Paramètres et contenus enregistrés.');
    } catch {
      showToast('Erreur lors de la sauvegarde.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const url = catForm.id
      ? `/api/admin/categories/${catForm.id}`
      : '/api/admin/categories';
    const res = await fetch(url, {
      method: catForm.id ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: catForm.name,
        description: catForm.description,
        imageUrl: catForm.imageUrl,
        iconKey: catForm.iconKey,
        sortOrder: Number(catForm.sortOrder) || 0,
        isActive: catForm.isActive,
      }),
    });
    if (res.ok) {
      showToast(catForm.id ? 'Catégorie mise à jour.' : 'Catégorie ajoutée.');
      setCatForm({
        id: 0,
        name: '',
        description: '',
        imageUrl: '',
        iconKey: 'camera',
        sortOrder: '0',
        isActive: true,
      });
      await Promise.all([loadAllAdminData(), refreshCategories()]);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      showToast('Catégorie supprimée.', 'info');
      await Promise.all([loadAllAdminData(), refreshCategories()]);
    }
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !authToken) return;
    const res = await fetch(`/api/admin/customers/${editingCustomer.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(editingCustomer),
    });
    if (res.ok) {
      showToast('Client mis à jour.');
      setEditingCustomer(null);
      await loadAllAdminData();
    }
  };

  const handleViewCustomerHistory = async (c: CustomerRow) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/customers/${c.id}/orders`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const list = await res.json();
      setCustomerOrdersModal({ customer: c, orders: list });
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/admin/promos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        code: promoForm.code,
        discountPercent: Number(promoForm.discountPercent),
        minOrderAmount: Number(promoForm.minOrderAmount),
      }),
    });
    if (res.ok) {
      showToast('Code promo créé.');
      setPromoForm({ code: '', discountPercent: '10', minOrderAmount: '50000' });
      await loadAllAdminData();
    }
  };

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'products', label: 'Produits', icon: Package },
    { id: 'orders', label: 'Commandes', icon: ShoppingCart },
    { id: 'customers', label: 'Clients', icon: Users },
    { id: 'categories', label: 'Catégories', icon: FolderTree },
    { id: 'promos', label: 'Codes promo', icon: Tag },
    { id: 'community', label: 'Titech Community', icon: Camera },
    { id: 'content', label: 'Contenu & Bannières', icon: BarChart3 },
    { id: 'settings', label: 'Paramètres boutique', icon: SettingsIcon },
  ];

  const maxChartAmount = Math.max(
    1,
    ...(stats?.salesChart.map((d) => d.amount) || [1])
  );

  return (
    <div className="min-h-screen bg-[#F3F7FA] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#121C26] text-white flex flex-col border-r border-[#253445] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#253445] flex items-center justify-between">
          <TitechLogo variant="light" size="sm" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#17C6EA] text-[#121C26]'
                    : 'text-white/70 hover:text-white hover:bg-[#1E2B38]'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#253445] space-y-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-white/80 bg-[#1E2B38] hover:text-[#17C6EA] flex items-center justify-between"
          >
            <span>Voir la boutique</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-white/65 hover:text-white flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion ({user?.username || user?.fullName})</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-[#F3F7FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-[#364A5F]/70">
              <span>Administration</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#121C26]">
                {navItems.find((n) => n.id === section)?.label}
              </span>
            </div>
          </div>

          <span className="text-xs font-mono text-[#364A5F]/65 hidden sm:inline">
            Thiès · FCFA
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {loading && !stats ? (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-xl bg-white border border-[#E5E7EB] animate-pulse"
                />
              ))}
            </div>
          ) : section === 'dashboard' && stats ? (
            <div className="space-y-8">
              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#364A5F]/65">
                    Chiffre d'affaires total
                  </p>
                  <p className="font-mono font-bold text-2xl text-[#121C26] tabular-nums mt-2">
                    {formatFCFA(stats.totalRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#364A5F]/65">
                    Commandes ({stats.pendingOrders} en attente ·{' '}
                    {stats.deliveredOrders} livrées)
                  </p>
                  <p className="font-mono font-bold text-2xl text-[#121C26] tabular-nums mt-2">
                    {stats.totalOrders}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#364A5F]/65">
                    Clients inscrits
                  </p>
                  <p className="font-mono font-bold text-2xl text-[#121C26] tabular-nums mt-2">
                    {stats.totalCustomers}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#364A5F]/65">
                    Catalogue ({stats.outOfStockProducts} en rupture)
                  </p>
                  <p className="font-mono font-bold text-2xl text-[#121C26] tabular-nums mt-2">
                    {stats.totalProducts} produits
                  </p>
                </div>
              </div>

              {/* Sales Chart + Top Products */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-display font-semibold text-base text-[#121C26]">
                      Ventes des 7 derniers jours (FCFA)
                    </h2>
                  </div>
                  <div className="h-56 flex items-end gap-3 pt-4">
                    {stats.salesChart.map((day) => {
                      const heightPct = Math.max(
                        6,
                        Math.round((day.amount / maxChartAmount) * 100)
                      );
                      return (
                        <div
                          key={day.label}
                          className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                        >
                          <span className="text-[10px] font-mono text-[#364A5F]/70 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                            {formatFCFA(day.amount)}
                          </span>
                          <div className="w-full bg-[#F3F7FA] rounded-t-md h-40 flex items-end overflow-hidden">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className="w-full bg-[#17C6EA] group-hover:bg-[#121C26] transition-colors rounded-t-md"
                            />
                          </div>
                          <span className="text-[11px] font-medium text-[#364A5F]/70 whitespace-nowrap">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6">
                  <h2 className="font-display font-semibold text-base text-[#121C26] mb-4">
                    Produits les plus vendus
                  </h2>
                  <div className="divide-y divide-[#F3F7FA] text-sm">
                    {stats.topProducts.map((p) => (
                      <div
                        key={p.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#121C26] truncate">
                            {p.name}
                          </p>
                          <p className="text-xs font-mono text-[#364A5F]/60">
                            {p.sku} · Stock: {p.stock}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-xs text-[#0A91B1] whitespace-nowrap tabular-nums">
                          {p.salesCount} vendus
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display font-semibold text-base text-[#121C26]">
                    Dernières commandes
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('orders')}
                    className="text-xs font-semibold text-[#0A91B1] hover:underline"
                  >
                    Tout voir
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-[#364A5F]/65 border-b border-[#E5E7EB]">
                      <tr>
                        <th className="py-2.5">Référence</th>
                        <th className="py-2.5">Client</th>
                        <th className="py-2.5">Ville</th>
                        <th className="py-2.5">Statut</th>
                        <th className="py-2.5 text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F7FA]">
                      {stats.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 font-mono font-semibold text-[#121C26]">
                            {o.orderNumber}
                          </td>
                          <td className="py-2.5">{o.customerName}</td>
                          <td className="py-2.5 text-xs text-[#364A5F]/70">
                            {o.city}
                          </td>
                          <td className="py-2.5 text-xs font-semibold">
                            {ORDER_STATUS_META[o.status]?.label || o.status}
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                            {formatFCFA(o.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : section === 'products' ? (
            <AdminProductsTab
              products={products}
              categories={categories}
              onRefresh={loadAllAdminData}
            />
          ) : section === 'orders' ? (
            <AdminOrdersTab orders={orders} onRefresh={loadAllAdminData} />
          ) : section === 'customers' ? (
            <div className="space-y-6">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#364A5F]/45 absolute left-3 top-3" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Rechercher un client..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#E5E7EB] text-sm outline-none"
                />
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F3F7FA] text-xs font-semibold border-b border-[#E5E7EB]">
                      <tr>
                        <th className="py-3 px-4">Client</th>
                        <th className="py-3 px-4">Téléphone / Ville</th>
                        <th className="py-3 px-4 text-right">Commandes</th>
                        <th className="py-3 px-4 text-right">Total achats</th>
                        <th className="py-3 px-4">Compte</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F7FA]">
                      {customers
                        .filter(
                          (c) =>
                            c.fullName
                              .toLowerCase()
                              .includes(customerSearch.toLowerCase()) ||
                            c.email
                              .toLowerCase()
                              .includes(customerSearch.toLowerCase())
                        )
                        .map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#121C26]">
                                {c.fullName}
                              </p>
                              <p className="text-xs text-[#364A5F]/65">
                                {c.email}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <p>{c.phone || '—'}</p>
                              <p className="text-[#364A5F]/65">{c.city}</p>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {c.ordersCount}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                              {formatFCFA(c.totalSpent)}
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold">
                              <span
                                className={
                                  c.isActive
                                    ? 'text-emerald-700'
                                    : 'text-red-600'
                                }
                              >
                                {c.isActive ? 'Actif' : 'Désactivé'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <button
                                type="button"
                                onClick={() => handleViewCustomerHistory(c)}
                                className="text-xs font-semibold text-[#0A91B1] hover:underline"
                              >
                                Historique
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCustomer(c)}
                                className="text-xs font-semibold text-[#121C26] hover:underline"
                              >
                                Modifier
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {editingCustomer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#121C26]/60 p-4">
                  <form
                    onSubmit={handleSaveCustomer}
                    className="bg-white rounded-xl border border-[#E5E7EB] w-full max-w-md p-6 space-y-4 text-sm"
                  >
                    <h3 className="font-display font-bold text-lg">
                      Modifier client
                    </h3>
                    <input
                      required
                      type="text"
                      value={editingCustomer.fullName}
                      onChange={(e) =>
                        setEditingCustomer({
                          ...editingCustomer,
                          fullName: e.target.value,
                        })
                      }
                      placeholder="Nom complet"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                    />
                    <input
                      type="text"
                      value={editingCustomer.phone || ''}
                      onChange={(e) =>
                        setEditingCustomer({
                          ...editingCustomer,
                          phone: e.target.value,
                        })
                      }
                      placeholder="Téléphone"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                    />
                    <input
                      type="text"
                      value={editingCustomer.city || ''}
                      onChange={(e) =>
                        setEditingCustomer({
                          ...editingCustomer,
                          city: e.target.value,
                        })
                      }
                      placeholder="Ville"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                    />
                    <input
                      type="text"
                      value={editingCustomer.address || ''}
                      onChange={(e) =>
                        setEditingCustomer({
                          ...editingCustomer,
                          address: e.target.value,
                        })
                      }
                      placeholder="Adresse"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                    />
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={editingCustomer.isActive}
                        onChange={(e) =>
                          setEditingCustomer({
                            ...editingCustomer,
                            isActive: e.target.checked,
                          })
                        }
                      />
                      <span>Compte actif</span>
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(null)}
                        className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {customerOrdersModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#121C26]/60 p-4">
                  <div className="bg-white rounded-xl border border-[#E5E7EB] w-full max-w-lg p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-display font-bold text-lg">
                        Commandes — {customerOrdersModal.customer.fullName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setCustomerOrdersModal(null)}
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    {customerOrdersModal.orders.length === 0 ? (
                      <p className="text-sm text-[#364A5F]/70">
                        Aucune commande pour ce client.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#F3F7FA] text-sm">
                        {customerOrdersModal.orders.map((ord) => (
                          <div
                            key={ord.id}
                            className="py-2.5 flex justify-between"
                          >
                            <div>
                              <p className="font-mono font-semibold">
                                {ord.orderNumber}
                              </p>
                              <p className="text-xs text-[#364A5F]/60">
                                {formatDateFr(ord.createdAt)} ·{' '}
                                {ORDER_STATUS_META[ord.status]?.label ||
                                  ord.status}
                              </p>
                            </div>
                            <span className="font-mono font-semibold tabular-nums">
                              {formatFCFA(ord.total)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : section === 'categories' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4 text-sm"
              >
                <h2 className="font-display font-bold text-base">
                  {catForm.id ? 'Modifier catégorie' : 'Nouvelle catégorie'}
                </h2>
                <input
                  required
                  type="text"
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Nom de la catégorie"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                />
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Description courte"
                  className="w-full p-3 rounded-lg border border-[#E5E7EB]"
                />
                <input
                  type="text"
                  value={catForm.imageUrl}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, imageUrl: e.target.value }))
                  }
                  placeholder="URL de l'image"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    value={catForm.sortOrder}
                    onChange={(e) =>
                      setCatForm((f) => ({ ...f, sortOrder: e.target.value }))
                    }
                    placeholder="Ordre"
                    className="h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                  />
                  <select
                    value={catForm.iconKey}
                    onChange={(e) =>
                      setCatForm((f) => ({ ...f, iconKey: e.target.value }))
                    }
                    className="h-10 px-3 rounded-lg border border-[#E5E7EB]"
                  >
                    {[
                      'camera',
                      'video',
                      'aperture',
                      'mic',
                      'sun',
                      'move',
                      'compass',
                      'disc',
                      'sliders',
                      'headphones',
                      'speaker',
                      'cable',
                      'radio',
                      'layers',
                    ].map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold"
                  >
                    {catForm.id ? 'Mettre à jour' : 'Ajouter'}
                  </button>
                  {catForm.id > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCatForm({
                          id: 0,
                          name: '',
                          description: '',
                          imageUrl: '',
                          iconKey: 'camera',
                          sortOrder: '0',
                          isActive: true,
                        })
                      }
                      className="px-3 h-10 rounded-lg border border-[#E5E7EB] text-xs"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3F7FA] text-xs font-semibold border-b border-[#E5E7EB]">
                    <tr>
                      <th className="py-3 px-4">Ordre</th>
                      <th className="py-3 px-4">Nom</th>
                      <th className="py-3 px-4">Slug</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F7FA]">
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {cat.sortOrder}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#121C26]">
                          {cat.name}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-[#364A5F]/60">
                          {cat.slug}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            type="button"
                            onClick={() =>
                              setCatForm({
                                id: cat.id,
                                name: cat.name,
                                description: cat.description,
                                imageUrl: cat.imageUrl,
                                iconKey: cat.iconKey,
                                sortOrder: String(cat.sortOrder),
                                isActive: cat.isActive,
                              })
                            }
                            className="p-2 text-[#0A91B1]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="p-2 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section === 'promos' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCreatePromo}
                className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4 text-sm"
              >
                <h2 className="font-display font-bold text-base">
                  Créer un code promo
                </h2>
                <input
                  required
                  type="text"
                  value={promoForm.code}
                  onChange={(e) =>
                    setPromoForm((f) => ({ ...f, code: e.target.value }))
                  }
                  placeholder="Code (ex: THIES20)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono uppercase"
                />
                <input
                  required
                  type="number"
                  min={1}
                  max={90}
                  value={promoForm.discountPercent}
                  onChange={(e) =>
                    setPromoForm((f) => ({
                      ...f,
                      discountPercent: e.target.value,
                    }))
                  }
                  placeholder="Réduction (%)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                />
                <input
                  required
                  type="number"
                  min={0}
                  value={promoForm.minOrderAmount}
                  onChange={(e) =>
                    setPromoForm((f) => ({
                      ...f,
                      minOrderAmount: e.target.value,
                    }))
                  }
                  placeholder="Minimum commande (FCFA)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Créer le code</span>
                </button>
              </form>

              <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3F7FA] text-xs font-semibold border-b border-[#E5E7EB]">
                    <tr>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Remise</th>
                      <th className="py-3 px-4">Minimum</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F7FA]">
                    {promos.map((pr) => (
                      <tr key={pr.id}>
                        <td className="py-3 px-4 font-mono font-bold">
                          {pr.code}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#0A91B1]">
                          -{pr.discountPercent}%
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {formatFCFA(pr.minOrderAmount)}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/promos/${pr.id}`, {
                                method: 'PUT',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${authToken}`,
                                },
                                body: JSON.stringify({ isActive: !pr.isActive }),
                              });
                              loadAllAdminData();
                            }}
                            className={
                              pr.isActive ? 'text-emerald-700' : 'text-red-600'
                            }
                          >
                            {pr.isActive ? 'Actif' : 'Inactif'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/promos/${pr.id}`, {
                                method: 'DELETE',
                                headers: {
                                  Authorization: `Bearer ${authToken}`,
                                },
                              });
                              loadAllAdminData();
                            }}
                            className="p-2 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section === 'community' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!authToken) return;
                  const res = await fetch('/api/admin/community', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${authToken}`,
                    },
                    body: JSON.stringify({
                      ...communityForm,
                      productId: communityForm.productId
                        ? Number(communityForm.productId)
                        : null,
                    }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    showToast('Publication Titech community ajoutée.');
                    setCommunityForm({
                      customerName: '',
                      customerRole: '',
                      city: 'Thiès',
                      caption: '',
                      imageUrl: '',
                      productId: '',
                    });
                    await loadAllAdminData();
                  } else {
                    showToast(data.error || 'Erreur lors de la création.', 'error');
                  }
                }}
                className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4 text-sm"
              >
                <h2 className="font-display font-bold text-base">
                  Ajouter un client à Titech community
                </h2>
                <input
                  required
                  type="text"
                  value={communityForm.customerName}
                  onChange={(e) =>
                    setCommunityForm((f) => ({ ...f, customerName: e.target.value }))
                  }
                  placeholder="Nom du client (ex: Ibrahima Sarr)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                />
                <input
                  required
                  type="text"
                  value={communityForm.customerRole}
                  onChange={(e) =>
                    setCommunityForm((f) => ({ ...f, customerRole: e.target.value }))
                  }
                  placeholder="Activité / Métier"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                />
                <input
                  required
                  type="text"
                  value={communityForm.city}
                  onChange={(e) =>
                    setCommunityForm((f) => ({ ...f, city: e.target.value }))
                  }
                  placeholder="Ville (ex: Thiès)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                />
                <select
                  value={communityForm.productId}
                  onChange={(e) =>
                    setCommunityForm((f) => ({ ...f, productId: e.target.value }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                >
                  <option value="">Produit associé (optionnel)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} — {p.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    required
                    type="text"
                    value={communityForm.imageUrl}
                    onChange={(e) =>
                      setCommunityForm((f) => ({ ...f, imageUrl: e.target.value }))
                    }
                    placeholder="URL image ou import"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#E5E7EB]"
                  />
                  <label className="px-3 h-10 rounded-lg bg-[#F3F7FA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !authToken) return;
                        const fd = new FormData();
                        fd.append('images', file);
                        const res = await fetch('/api/admin/upload', {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${authToken}` },
                          body: fd,
                        });
                        const data = await res.json();
                        if (res.ok && data.urls?.[0]) {
                          setCommunityForm((f) => ({ ...f, imageUrl: data.urls[0] }));
                          showToast('Photo importée.');
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  required
                  rows={3}
                  value={communityForm.caption}
                  onChange={(e) =>
                    setCommunityForm((f) => ({ ...f, caption: e.target.value }))
                  }
                  placeholder="Témoignage / légende sur l'utilisation du produit..."
                  className="w-full p-3 rounded-lg border border-[#E5E7EB]"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publier dans la communauté</span>
                </button>
              </form>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {communityList.map((post) => (
                  <div
                    key={post.id}
                    className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#F3F7FA]">
                      <SafeImage
                        src={post.imageUrl}
                        alt={post.customerName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <p className="font-display font-semibold text-sm text-[#121C26]">
                          {post.customerName}
                        </p>
                        <p className="text-xs text-[#364A5F]/65">
                          {post.customerRole} · {post.city}
                        </p>
                        <p className="text-xs text-[#364A5F] mt-2 line-clamp-2">
                          “{post.caption}”
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#F3F7FA] text-xs">
                        <span className="font-medium text-[#0A91B1] truncate">
                          {post.productName || 'Sans produit lié'}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/community/${post.id}`, {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${authToken}` },
                            });
                            showToast('Publication supprimée.', 'info');
                            await loadAllAdminData();
                          }}
                          className="p-1.5 text-red-600 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6 text-sm max-w-4xl"
            >
              {section === 'content' ? (
                <>
                  <h2 className="font-display font-bold text-xl text-[#121C26]">
                    Contenu d'accueil &amp; Bannières
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Sur-titre Hero
                      </label>
                      <input
                        type="text"
                        value={settingsForm.heroBanner.eyebrow}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            heroBanner: {
                              ...s.heroBanner,
                              eyebrow: e.target.value,
                            },
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Titre principal Hero
                      </label>
                      <input
                        type="text"
                        value={settingsForm.heroBanner.title}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            heroBanner: {
                              ...s.heroBanner,
                              title: e.target.value,
                            },
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Sous-titre Hero
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.heroBanner.subtitle}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            heroBanner: {
                              ...s.heroBanner,
                              subtitle: e.target.value,
                            },
                          }))
                        }
                        className="w-full p-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Texte bouton CTA
                        </label>
                        <input
                          type="text"
                          value={settingsForm.heroBanner.ctaLabel}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              heroBanner: {
                                ...s.heroBanner,
                                ctaLabel: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Image bannière (URL ou import)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsForm.heroBanner.imageUrl}
                            onChange={(e) =>
                              setSettingsForm((s) => ({
                                ...s,
                                heroBanner: {
                                  ...s.heroBanner,
                                  imageUrl: e.target.value,
                                },
                              }))
                            }
                            className="flex-1 h-10 px-3 rounded-lg border border-[#E5E7EB]"
                          />
                          <label className="px-3 h-10 rounded-lg bg-[#F3F7FA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleUploadBanner}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#F3F7FA] space-y-3">
                      <label className="flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={settingsForm.promoBanner.enabled}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              promoBanner: {
                                ...s.promoBanner,
                                enabled: e.target.checked,
                              },
                            }))
                          }
                        />
                        <span>Afficher la bannière promotionnelle supérieure</span>
                      </label>
                      <input
                        type="text"
                        value={settingsForm.promoBanner.text}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            promoBanner: {
                              ...s.promoBanner,
                              text: e.target.value,
                            },
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Informations de livraison
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.deliveryInfo}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            deliveryInfo: e.target.value,
                          }))
                        }
                        className="w-full p-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display font-bold text-xl text-[#121C26]">
                    Paramètres généraux de la boutique
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Nom de la boutique
                      </label>
                      <input
                        type="text"
                        value={settingsForm.storeName}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            storeName: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Téléphone
                      </label>
                      <input
                        type="text"
                        value={settingsForm.phone}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, phone: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Numéro WhatsApp Business (format international sans +)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.whatsappNumber}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        E-mail contact
                      </label>
                      <input
                        type="email"
                        value={settingsForm.email}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, email: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">
                        Adresse showroom
                      </label>
                      <input
                        type="text"
                        value={settingsForm.address}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            address: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Horaires d'ouverture
                      </label>
                      <input
                        type="text"
                        value={settingsForm.openingHours}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            openingHours: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Devise
                      </label>
                      <input
                        type="text"
                        value={settingsForm.currency}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            currency: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#F3F7FA]">
                    <h3 className="font-semibold text-sm mb-3">
                      Frais de livraison (FCFA)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs mb-1">Thiès</label>
                        <input
                          type="number"
                          value={settingsForm.shippingFees.standard_thies}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              shippingFees: {
                                ...s.shippingFees,
                                standard_thies: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">Dakar Express</label>
                        <input
                          type="number"
                          value={settingsForm.shippingFees.express_dakar}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              shippingFees: {
                                ...s.shippingFees,
                                express_dakar: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">
                          Régions Sénégal
                        </label>
                        <input
                          type="number"
                          value={settingsForm.shippingFees.national_senegal}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              shippingFees: {
                                ...s.shippingFees,
                                national_senegal: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#F3F7FA]">
                    <h3 className="font-semibold text-sm mb-3">
                      Moyens de paiement activés
                    </h3>
                    <div className="flex flex-wrap gap-4 text-xs font-medium">
                      {[
                        { key: 'cash_on_delivery', label: 'Paiement à la livraison' },
                        { key: 'wave', label: 'Wave' },
                        { key: 'orange_money', label: 'Orange Money' },
                        { key: 'free_money', label: 'Free Money' },
                      ].map((pm) => (
                        <label key={pm.key} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={settingsForm.paymentMethods?.[pm.key] !== false}
                            onChange={(e) =>
                              setSettingsForm((s) => ({
                                ...s,
                                paymentMethods: {
                                  ...s.paymentMethods,
                                  [pm.key]: e.target.checked,
                                },
                              }))
                            }
                          />
                          <span>{pm.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-[#E5E7EB]">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold hover:bg-[#121C26] transition-colors"
                >
                  {savingSettings
                    ? 'Enregistrement...'
                    : 'Enregistrer les paramètres'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};

export const AdminDashboardPage: React.FC = () => (
  <AdminAuthGate>
    <AdminWorkspace />
  </AdminAuthGate>
);
