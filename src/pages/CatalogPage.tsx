import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';

interface CatalogPageProps {
  mode: 'catalog' | 'category' | 'categories' | 'promotions';
  categorySlug?: string;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({
  mode,
  categorySlug,
}) => {
  const { categories, navigate } = useStore();
  const urlParams = new URLSearchParams(window.location.search);

  const [q, setQ] = useState(urlParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(categorySlug || '');
  const [selectedBrand, setSelectedBrand] = useState(
    urlParams.get('brand') || ''
  );
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [promoOnly, setPromoOnly] = useState(mode === 'promotions');
  const [sort, setSort] = useState('popular');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(categorySlug || '');
  }, [categorySlug]);

  useEffect(() => {
    setPromoOnly(mode === 'promotions');
  }, [mode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ(params.get('q') || '');
    if (params.get('brand')) setSelectedBrand(params.get('brand') || '');
  }, [window.location.search]);

  useEffect(() => {
    if (mode === 'categories') return;
    let mounted = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    if (selectedBrand) params.set('brand', selectedBrand);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly) params.set('inStock', 'true');
    if (promoOnly) params.set('promo', 'true');
    if (sort) params.set('sort', sort);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (mounted && Array.isArray(data)) setProducts(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [
    mode,
    q,
    selectedCategory,
    selectedBrand,
    minPrice,
    maxPrice,
    inStockOnly,
    promoOnly,
    sort,
  ]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory),
    [categories, selectedCategory]
  );

  const uniqueBrands = useMemo(
    () => [
      'Sony',
      'Blackmagic Design',
      'RØDE',
      'Aputure',
      'DJI',
      'Zoom',
      'Sennheiser',
      'Yamaha',
      'SmallRig',
    ],
    []
  );

  // Directory view for all 14 categories
  if (mode === 'categories') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10">
          <h1 className="font-display font-bold text-3xl text-[#121C26]">
            Toutes nos catégories audiovisuelles
          </h1>
          <p className="text-sm text-[#364A5F]/75 mt-2">
            Explorez nos 14 rayons spécialisés disponibles à Thiès et en livraison partout au Sénégal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/categorie/${cat.slug}`)}
              className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden text-left flex flex-col hover:border-[#17C6EA] hover:shadow-md transition-all"
            >
              <div className="aspect-[16/9] bg-[#F3F7FA] overflow-hidden">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <h2 className="font-display font-semibold text-lg text-[#121C26] group-hover:text-[#0A91B1] transition-colors">
                  {cat.name}
                </h2>
                <p className="text-sm text-[#364A5F]/75 mt-1 line-clamp-2">
                  {cat.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0A91B1] mb-1">
            {mode === 'promotions'
              ? 'Offres Spéciales'
              : activeCategoryObj
                ? 'Catégorie'
                : 'Catalogue TITECH'}
          </p>
          <h1 className="font-display font-bold text-3xl text-[#121C26]">
            {mode === 'promotions'
              ? 'Promotions Audiovisuelles'
              : activeCategoryObj
                ? activeCategoryObj.name
                : 'Tous nos équipements'}
          </h1>
          {activeCategoryObj?.description && (
            <p className="text-sm text-[#364A5F]/75 mt-1">
              {activeCategoryObj.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E5E7EB] text-sm font-medium text-[#121C26]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtres</span>
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Trier les produits"
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#121C26] outline-none focus:border-[#17C6EA]"
          >
            <option value="popular">Trier : Popularité</option>
            <option value="newest">Trier : Nouveautés</option>
            <option value="price_asc">Prix : Croissant</option>
            <option value="price_desc">Prix : Décroissant</option>
          </select>
        </div>
      </div>

      <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-[#121C26] inline-flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#0A91B1]" />
                <span>Filtres</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setSelectedCategory('');
                  setSelectedBrand('');
                  setMinPrice('');
                  setMaxPrice('');
                  setInStockOnly(false);
                  setPromoOnly(false);
                  if (mode === 'category') navigate('/catalogue');
                }}
                className="text-xs font-medium text-[#0A91B1] hover:underline"
              >
                Réinitialiser
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Recherche
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#364A5F]/45 absolute left-3 top-3" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Nom, SKU, marque..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F3F7FA] text-sm text-[#121C26] outline-none focus:bg-white focus:ring-1 focus:ring-[#17C6EA]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Catégorie
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#F3F7FA] text-sm text-[#121C26] outline-none"
              >
                <option value="">Toutes les catégories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Marque
              </label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#F3F7FA] text-sm text-[#121C26] outline-none"
              >
                <option value="">Toutes les marques</option>
                {uniqueBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Budget (FCFA)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min"
                  className="h-10 px-3 rounded-lg bg-[#F3F7FA] text-sm tabular-nums outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max"
                  className="h-10 px-3 rounded-lg bg-[#F3F7FA] text-sm tabular-nums outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#F3F7FA]">
              <label className="flex items-center gap-2.5 text-sm text-[#121C26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded border-[#E5E7EB] text-[#0A91B1]"
                />
                <span>En stock uniquement</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#121C26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoOnly}
                  onChange={(e) => setPromoOnly(e.target.checked)}
                  className="rounded border-[#E5E7EB] text-[#0A91B1]"
                />
                <span>En promotion uniquement</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product Results Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4 text-xs text-[#364A5F]/70">
            <span className="tabular-nums">
              {loading
                ? 'Chargement...'
                : `${products.length} équipement${products.length > 1 ? 's' : ''} trouvé${products.length > 1 ? 's' : ''}`}
            </span>
            {(q || selectedBrand || selectedCategory) && (
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setSelectedBrand('');
                  setSelectedCategory('');
                }}
                className="inline-flex items-center gap-1 text-[#0A91B1] font-medium"
              >
                <X className="w-3.5 h-3.5" />
                <span>Effacer les filtres actifs</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-xl bg-[#F3F7FA] animate-pulse border border-[#E5E7EB]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-12 text-center">
              <p className="font-display font-semibold text-lg text-[#121C26] mb-2">
                Aucun produit ne correspond à votre recherche
              </p>
              <p className="text-sm text-[#364A5F]/75 mb-6">
                Essayez d’élargir vos critères ou réinitialisez les filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setSelectedCategory('');
                  setSelectedBrand('');
                  setMinPrice('');
                  setMaxPrice('');
                  setInStockOnly(false);
                  setPromoOnly(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
              >
                Tout afficher
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
