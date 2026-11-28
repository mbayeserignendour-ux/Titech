import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatFCFA } from '../utils/format';
import { SafeImage } from './SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const freeShippingThreshold = 500000;
  const remainingForFree = Math.max(0, freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#121C26]/65 backdrop-blur-[2px]"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside
        aria-label="Panier d'achat"
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E5E7EB]"
      >
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0A91B1]" />
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              Votre panier ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Fermer le panier"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#364A5F] hover:bg-[#F3F7FA] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F3F7FA] border-b border-[#E5E7EB] text-xs text-[#364A5F]">
            {remainingForFree === 0 ? (
              <span className="font-medium text-[#0A91B1]">
                Livraison offerte à Thiès et Dakar débloquée.
              </span>
            ) : (
              <span>
                Ajoutez{' '}
                <strong className="font-mono tabular-nums text-[#121C26]">
                  {formatFCFA(remainingForFree)}
                </strong>{' '}
                pour bénéficier de la livraison gratuite à Thiès &amp; Dakar.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#F3F7FA]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag
                className="w-12 h-12 text-[#364A5F]/25 mb-4"
                strokeWidth={1.5}
              />
              <p className="font-display font-semibold text-base text-[#121C26] mb-1">
                Votre panier est vide
              </p>
              <p className="text-sm text-[#364A5F]/75 mb-6 max-w-xs">
                Explorez notre catalogue de matériel photo, vidéo et sonorisation professionnelle.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/catalogue');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
              >
                Découvrir le catalogue
              </button>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div key={product.id} className="py-4 flex gap-4">
                <div
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate(`/produit/${product.slug}`);
                  }}
                  className="w-20 h-20 rounded-lg bg-[#F3F7FA] overflow-hidden shrink-0 cursor-pointer border border-[#E5E7EB]"
                >
                  <SafeImage
                    src={product.imagesJson?.[0]}
                    alt={product.name}
                    fallbackLabel={product.brand}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate(`/produit/${product.slug}`);
                      }}
                      className="text-left font-medium text-sm text-[#121C26] hover:text-[#0A91B1] line-clamp-2"
                    >
                      {product.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label="Supprimer l'article"
                      className="text-[#364A5F]/55 hover:text-red-600 p-1 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        aria-label="Diminuer la quantité"
                        className="w-8 h-8 flex items-center justify-center text-[#121C26] hover:bg-[#F3F7FA] rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-mono font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        aria-label="Augmenter la quantité"
                        className="w-8 h-8 flex items-center justify-center text-[#121C26] hover:bg-[#F3F7FA] rounded-r-lg"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="font-mono font-semibold text-sm text-[#121C26] tabular-nums">
                      {formatFCFA(product.price * quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E5E7EB] bg-[#F3F7FA]/70 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#364A5F]">Sous-total</span>
              <span className="font-mono font-bold text-lg text-[#121C26] tabular-nums">
                {formatFCFA(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#364A5F]/75">
              Frais de livraison et codes promo calculés à l’étape suivante.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('/commande');
              }}
              className="w-full py-3.5 px-5 rounded-lg bg-[#17C6EA] text-[#121C26] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#121C26] hover:text-white transition-colors"
            >
              <span>Passer la commande</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
