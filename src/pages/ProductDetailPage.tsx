import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import type { Product, Review } from '../types';
import { buildWhatsAppUrl, formatDateFr, formatFCFA } from '../utils/format';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  slug,
}) => {
  const {
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    settings,
    user,
    authToken,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setActiveImgIdx(0);
    setQuantity(1);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data) => {
        if (mounted) {
          setProduct(data.product);
          setReviews(data.reviews || []);
          setSimilar(data.similar || []);
        }
      })
      .catch(() => {
        if (mounted) setProduct(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !authToken) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      setReviews((prev) => [data, ...prev]);
      setReviewComment('');
      showToast('Merci ! Votre avis a été publié.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] rounded-xl bg-[#F3F7FA] animate-pulse" />
          <div className="lg:col-span-5 h-96 rounded-xl bg-[#F3F7FA] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#121C26] mb-3">
          Produit introuvable
        </h1>
        <p className="text-sm text-[#364A5F]/75 mb-6">
          Ce matériel n’est plus disponible ou l’adresse est incorrecte.
        </p>
        <button
          type="button"
          onClick={() => navigate('/catalogue')}
          className="px-5 py-2.5 rounded-lg bg-[#121C26] text-white text-sm font-semibold"
        >
          Retour au catalogue
        </button>
      </div>
    );
  }

  const images =
    product.imagesJson && product.imagesJson.length > 0
      ? product.imagesJson
      : [''];
  const isSaved = wishlistIds.includes(product.id);
  const hasPromo = product.oldPrice !== null && product.oldPrice > product.price;
  const discountPct = hasPromo
    ? Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)
    : 0;

  const whatsappProductUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Bonjour TITECH, je souhaite commander le produit : ${product.name} (Réf: ${product.sku}) au prix de ${formatFCFA(product.price)}.`
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#364A5F]/70 mb-8">
        <button
          type="button"
          onClick={() => navigate('/catalogue')}
          className="inline-flex items-center gap-1.5 hover:text-[#121C26] font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Catalogue</span>
        </button>
        {product.categoryName && (
          <>
            <span>/</span>
            <button
              type="button"
              onClick={() => navigate(`/categorie/${product.categorySlug}`)}
              className="hover:text-[#121C26]"
            >
              {product.categoryName}
            </button>
          </>
        )}
        <span>/</span>
        <span className="text-[#121C26] font-medium truncate">{product.name}</span>
      </div>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] rounded-xl bg-[#F3F7FA] border border-[#E5E7EB] overflow-hidden">
            <SafeImage
              src={images[activeImgIdx]}
              alt={product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    activeImgIdx === idx
                      ? 'border-[#17C6EA]'
                      : 'border-[#E5E7EB] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={imgUrl}
                    alt={`${product.name} vue ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Purchase Panel Right */}
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#364A5F]/70 mb-2">
              <span>
                {product.brand} · Réf.{' '}
                <strong className="font-mono text-[#121C26]">{product.sku}</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#121C26]">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span className="tabular-nums">{product.ratingAvg}</span>
                <span className="text-[#364A5F]/60">({reviews.length})</span>
              </span>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26] leading-tight [text-wrap:balance]">
              {product.name}
            </h1>
          </div>

          <div className="py-4 border-y border-[#F3F7FA] flex items-baseline justify-between gap-4">
            <div>
              {hasPromo && (
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm text-[#364A5F]/50 line-through tabular-nums">
                    {formatFCFA(product.oldPrice!)}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#0A91B1]">
                    -{discountPct}%
                  </span>
                </div>
              )}
              <p className="font-mono font-bold text-2xl sm:text-3xl text-[#121C26] tabular-nums">
                {formatFCFA(product.price)}
              </p>
            </div>

            <div className="text-right text-xs">
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <Check className="w-4 h-4" />
                  <span>En stock ({product.stock} unités)</span>
                </span>
              ) : (
                <span className="font-semibold text-red-600">
                  Rupture de stock
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-[#364A5F] leading-relaxed">
            {product.description}
          </p>

          {/* Quantity & Actions */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg h-12 bg-[#F3F7FA]">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                  className="w-11 h-full flex items-center justify-center text-[#121C26] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono font-semibold text-sm tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock}
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock || 1, q + 1))
                  }
                  aria-label="Augmenter la quantité"
                  className="w-11 h-full flex items-center justify-center text-[#121C26] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, quantity, true)}
                className="flex-1 h-12 px-5 rounded-lg bg-[#121C26] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors disabled:bg-[#F3F7FA] disabled:text-[#364A5F]/40"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Ajouter au panier</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Ajouter aux favoris"
                className={`w-12 h-12 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                  isSaved
                    ? 'bg-[#121C26] text-white border-[#121C26]'
                    : 'bg-white text-[#121C26] border-[#E5E7EB] hover:border-[#121C26]'
                }`}
              >
                <Heart
                  className="w-5 h-5"
                  fill={isSaved ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, quantity, false);
                  navigate('/commande');
                }}
                className="h-12 px-5 rounded-lg bg-[#17C6EA] text-[#121C26] font-semibold text-sm hover:bg-[#121C26] transition-colors disabled:opacity-40"
              >
                Acheter maintenant
              </button>

              <a
                href={whatsappProductUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-5 rounded-lg border border-[#E5E7EB] bg-[#F3F7FA] text-[#121C26] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:border-[#121C26] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>Commander sur WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F3F7FA] space-y-2.5 text-xs text-[#364A5F]/80">
            <p className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#0A91B1] shrink-0" />
              <span>Livraison jour même à Thiès · 24h à Dakar · 48h Régions</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0A91B1] shrink-0" />
              <span>Garantie matérielle TITECH &amp; facture PDF officielle</span>
            </p>
          </div>
        </div>
      </div>

      {/* Technical Specs & Reviews */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Specs Table */}
        <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8">
          <h2 className="font-display font-bold text-xl text-[#121C26] mb-5">
            Caractéristiques techniques
          </h2>
          {product.specsJson && product.specsJson.length > 0 ? (
            <dl className="divide-y divide-[#F3F7FA] text-sm">
              {product.specsJson.map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1"
                >
                  <dt className="font-medium text-[#364A5F]/70">{spec.label}</dt>
                  <dd className="font-semibold text-[#121C26] sm:text-right">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-[#364A5F]/70">
              Spécifications constructeur conformes à la fiche d’origine.
            </p>
          )}
        </div>

        {/* Customer Reviews */}
        <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-[#121C26]">
              Avis clients ({reviews.length})
            </h2>
            <span className="font-mono font-semibold text-sm text-[#0A91B1] tabular-nums">
              {product.ratingAvg} / 5
            </span>
          </div>

          {user ? (
            <form
              onSubmit={handleSubmitReview}
              className="p-4 rounded-lg bg-[#F3F7FA] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#121C26]">
                  Laisser un avis ({user.fullName})
                </span>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-8 px-2 rounded bg-white border border-[#E5E7EB] text-xs font-medium"
                >
                  <option value={5}>5 étoiles</option>
                  <option value={4}>4 étoiles</option>
                  <option value={3}>3 étoiles</option>
                  <option value={2}>2 étoiles</option>
                  <option value={1}>1 étoile</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Partagez votre retour d'expérience sur cet équipement..."
                className="w-full p-3 rounded-lg bg-white border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-4 py-2 rounded-lg bg-[#121C26] text-white text-xs font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
              >
                {submittingReview ? 'Publication...' : 'Publier mon avis'}
              </button>
            </form>
          ) : (
            <div className="p-4 rounded-lg bg-[#F3F7FA] flex items-center justify-between gap-3">
              <span className="text-xs text-[#364A5F]">
                Connectez-vous pour publier un avis vérifié.
              </span>
              <button
                type="button"
                onClick={() => navigate('/compte')}
                className="text-xs font-semibold text-[#0A91B1] hover:underline whitespace-nowrap"
              >
                Se connecter
              </button>
            </div>
          )}

          <div className="divide-y divide-[#F3F7FA]">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#364A5F]/70 py-4">
                Aucun avis pour le moment. Soyez le premier à évaluer ce produit.
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#121C26]">
                      {rev.authorName}
                    </span>
                    <span className="text-[#364A5F]/60">
                      {formatDateFr(rev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                  </div>
                  <p className="text-sm text-[#364A5F] leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Similar Products */}
      {similar.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5E7EB]">
          <h2 className="font-display font-bold text-2xl text-[#121C26] mb-6">
            Produits similaires
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
