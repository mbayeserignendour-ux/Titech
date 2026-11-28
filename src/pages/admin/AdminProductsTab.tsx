import React, { useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useStore } from '../../context/StoreContext';
import type { Category, Product, ProductSpec } from '../../types';
import { formatFCFA } from '../../utils/format';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
}

interface ProductFormState {
  id?: number;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  price: string;
  oldPrice: string;
  stock: string;
  description: string;
  images: string[];
  specs: ProductSpec[];
  isPublished: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  name: '',
  brand: '',
  categoryId: '',
  price: '',
  oldPrice: '',
  stock: '5',
  description: '',
  images: [],
  specs: [{ label: '', value: '' }],
  isPublished: true,
  isFeatured: false,
  isBestSeller: false,
  isNew: true,
};

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  categories,
  onRefresh,
}) => {
  const { authToken, showToast } = useStore();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ? String(categories[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId ? String(p.categoryId) : '',
      price: String(p.price),
      oldPrice: p.oldPrice ? String(p.oldPrice) : '',
      stock: String(p.stock),
      description: p.description,
      images: p.imagesJson || [],
      specs:
        p.specsJson && p.specsJson.length > 0
          ? p.specsJson
          : [{ label: '', value: '' }],
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNew: p.isNew,
    });
    setModalOpen(true);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !authToken) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload échoué.');
      setForm((prev) => ({ ...prev, images: [...prev.images, ...data.urls] }));
      showToast(`${data.urls.length} image(s) téléchargée(s).`);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSaving(true);
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        brand: form.brand,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        price: Number(form.price),
        oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
        stock: Number(form.stock),
        description: form.description,
        imagesJson: form.images,
        specsJson: form.specs.filter((s) => s.label.trim() && s.value.trim()),
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        isBestSeller: form.isBestSeller,
        isNew: form.isNew,
      };
      const url = form.id
        ? `/api/admin/products/${form.id}`
        : '/api/admin/products';
      const res = await fetch(url, {
        method: form.id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      showToast(form.id ? 'Produit mis à jour.' : 'Produit créé.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (p: Product) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ...p,
          isPublished: !p.isPublished,
        }),
      });
      if (!res.ok) throw new Error('Erreur');
      showToast(!p.isPublished ? 'Produit publié.' : 'Produit masqué.');
      await onRefresh();
    } catch {
      showToast('Impossible de modifier la visibilité.', 'error');
    }
  };

  const handleDelete = async (p: Product) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Erreur');
      showToast('Produit supprimé.', 'info');
      await onRefresh();
    } catch {
      showToast('Erreur lors de la suppression.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#364A5F]/45 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher produit, SKU, marque..."
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#121C26] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un produit</span>
        </button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7FA] text-xs font-semibold text-[#364A5F] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-3 px-4">Produit</th>
                <th className="py-3 px-4">Catégorie</th>
                <th className="py-3 px-4 text-right">Prix</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F7FA]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#F3F7FA]/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg bg-[#F3F7FA] overflow-hidden shrink-0 border border-[#E5E7EB]">
                        <SafeImage
                          src={p.imagesJson?.[0]}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#121C26] truncate max-w-xs">
                          {p.name}
                        </p>
                        <p className="text-xs font-mono text-[#364A5F]/60">
                          {p.sku} · {p.brand}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#364A5F]/80">
                    {p.categoryName || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <span className="font-semibold text-[#121C26]">
                      {formatFCFA(p.price)}
                    </span>
                    {p.oldPrice && (
                      <span className="block text-[11px] text-[#364A5F]/50 line-through">
                        {formatFCFA(p.oldPrice)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        p.stock <= 0 ? 'text-red-600' : 'text-[#121C26]'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`font-semibold ${
                        p.isPublished ? 'text-emerald-700' : 'text-[#364A5F]/50'
                      }`}
                    >
                      {p.isPublished ? 'Publié' : 'Masqué'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(p)}
                        title={p.isPublished ? 'Masquer' : 'Publier'}
                        className="p-2 rounded-lg text-[#364A5F] hover:bg-[#F3F7FA]"
                      >
                        {p.isPublished ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title="Modifier"
                        className="p-2 rounded-lg text-[#0A91B1] hover:bg-blue-50"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        title="Supprimer"
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#121C26]/60 p-4">
          <div className="bg-white rounded-xl border border-[#E5E7EB] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#121C26]">
                {form.id ? 'Modifier le produit' : 'Nouveau produit TITECH'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 overflow-y-auto space-y-5 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nom du produit *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Marque *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.brand}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, brand: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Référence SKU *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.sku}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sku: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Catégorie
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, categoryId: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB]"
                  >
                    <option value="">Sans catégorie</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Prix (FCFA) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.price}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, price: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Ancien prix promo (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.oldPrice}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, oldPrice: e.target.value }))
                    }
                    placeholder="Laisser vide si hors promo"
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Stock disponible *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stock: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description détaillée *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full p-3 rounded-lg border border-[#E5E7EB]"
                />
              </div>

              {/* Images Upload & URLs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Images du produit ({form.images.length})
                  </label>
                  <label className="px-3 py-1.5 rounded-lg bg-[#F3F7FA] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#121C26] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Envoi...' : 'Importer fichiers'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Ou coller une URL d'image (https://... ou /src/assets/...)"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#E5E7EB] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setForm((f) => ({
                          ...f,
                          images: [...f.images, imageUrlInput.trim()],
                        }));
                        setImageUrlInput('');
                      }
                    }}
                    className="px-3 h-9 rounded-lg bg-[#121C26] text-white text-xs font-semibold"
                  >
                    Ajouter URL
                  </button>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative w-20 h-20 rounded-lg border border-[#E5E7EB] overflow-hidden bg-[#F3F7FA]"
                      >
                        <SafeImage
                          src={url}
                          alt="Aperçu"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: f.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Specs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Caractéristiques techniques
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        specs: [...f.specs, { label: '', value: '' }],
                      }))
                    }
                    className="text-xs font-semibold text-[#0A91B1]"
                  >
                    + Ajouter ligne
                  </button>
                </div>
                {form.specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={spec.label}
                      onChange={(e) => {
                        const next = [...form.specs];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setForm((f) => ({ ...f, specs: next }));
                      }}
                      placeholder="Caractéristique (ex: Capteur)"
                      className="h-9 px-3 rounded-lg border border-[#E5E7EB] text-xs"
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) => {
                        const next = [...form.specs];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setForm((f) => ({ ...f, specs: next }));
                      }}
                      placeholder="Valeur (ex: Plein Format 33 MP)"
                      className="h-9 px-3 rounded-lg border border-[#E5E7EB] text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-5 pt-2 border-t border-[#F3F7FA]">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isPublished: e.target.checked }))
                    }
                  />
                  <span>Publié sur la boutique</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isBestSeller: e.target.checked }))
                    }
                  />
                  <span>Meilleure vente</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={form.isNew}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isNew: e.target.checked }))
                    }
                  />
                  <span>Nouveauté</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                    }
                  />
                  <span>Mis en avant</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold hover:bg-[#121C26]"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer le produit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
