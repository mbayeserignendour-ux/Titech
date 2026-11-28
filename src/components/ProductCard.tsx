import React from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { formatFCFA } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const hasPromo = product.oldPrice !== null && product.oldPrice > product.price;
  const discountPct = hasPromo
    ? Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)
    : 0;
  const coverImage = product.imagesJson?.[0] || '';

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#17C6EA]/60">
      <div
        onClick={() => navigate(`/produit/${product.slug}`)}
        className="relative aspect-[4/3] bg-[#F3F7FA] overflow-hidden cursor-pointer"
      >
        <SafeImage
          src={coverImage}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={
            isSaved ? 'Retirer des favoris' : 'Ajouter aux favoris'
          }
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
            isSaved
              ? 'bg-[#121C26] text-[#17C6EA] border-[#121C26]'
              : 'bg-white/90 text-[#121C26] border-[#E5E7EB] hover:border-[#17C6EA]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#364A5F]/80 mb-1.5">
            <span className="font-medium truncate">
              {product.brand}
              {product.categoryName ? ` · ${product.categoryName}` : ''}
            </span>
            {hasPromo ? (
              <span className="font-mono font-semibold text-[#0A91B1] shrink-0">
                -{discountPct}%
              </span>
            ) : product.stock <= 0 ? (
              <span className="font-medium text-red-600 shrink-0">Rupture</span>
            ) : product.isNew ? (
              <span className="font-medium text-[#0A91B1] shrink-0">Nouveau</span>
            ) : null}
          </div>

          <h3
            onClick={() => navigate(`/produit/${product.slug}`)}
            className="font-display font-semibold text-base text-[#121C26] leading-snug line-clamp-2 cursor-pointer group-hover:text-[#0A91B1] transition-colors"
          >
            {product.name}
          </h3>
        </div>

        <div className="pt-3 border-t border-[#F3F7FA] flex items-end justify-between gap-3">
          <div className="min-w-0">
            {hasPromo && (
              <p className="text-xs text-[#364A5F]/55 line-through tabular-nums">
                {formatFCFA(product.oldPrice!)}
              </p>
            )}
            <p className="font-mono font-semibold text-[15px] text-[#121C26] tabular-nums">
              {formatFCFA(product.price)}
            </p>
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1, true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors bg-[#121C26] text-white hover:bg-[#17C6EA] hover:text-[#121C26] disabled:bg-[#F3F7FA] disabled:text-[#364A5F]/40 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock > 0 ? 'Ajouter' : 'Épuisé'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
