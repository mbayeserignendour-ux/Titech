import React, { useCallback, useEffect, useState } from 'react';
import {
  Aperture,
  ArrowRight,
  Award,
  Cable,
  Camera,
  Check,
  Compass,
  Disc,
  Headphones,
  Layers,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Mic,
  Move,
  Radio,
  ShieldCheck,
  Sliders,
  Speaker,
  Star,
  Sun,
  Truck,
  Video,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import type { CommunityPost, CustomerReviewItem, Product } from '../types';
import { buildWhatsAppUrl, formatDateFr, formatFCFA } from '../utils/format';

const CATEGORY_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  camera: Camera,
  video: Video,
  aperture: Aperture,
  mic: Mic,
  sun: Sun,
  move: Move,
  compass: Compass,
  disc: Disc,
  sliders: Sliders,
  headphones: Headphones,
  speaker: Speaker,
  cable: Cable,
  radio: Radio,
  layers: Layers,
};

const PARTNER_BRANDS = [
  'Sony',
  'Blackmagic Design',
  'Canon',
  'RØDE',
  'DJI',
  'Aputure',
  'Sennheiser',
  'Zoom',
  'Yamaha',
  'SmallRig',
];

export const HomePage: React.FC = () => {
  const { settings, categories, navigate, user, authToken, showToast } =
    useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [reviewsData, setReviewsData] = useState<{
    reviews: CustomerReviewItem[];
    totalReviews: number;
    averageRating: string;
  }>({ reviews: [], totalReviews: 0, averageRating: '4.9' });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'best' | 'new' | 'promo'>('best');

  // Interactive reviews filtering & submission state
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewProductId, setReviewProductId] = useState<number>(0);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const r = await fetch('/api/reviews');
      if (r.ok) {
        const data = await r.json();
        if (data && Array.isArray(data.reviews)) {
          setReviewsData({
            reviews: data.reviews,
            totalReviews: Number(data.totalReviews) || data.reviews.length,
            averageRating: String(data.averageRating || '4.9'),
          });
        }
      }
    } catch {
      // keep existing state
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      fetch('/api/products').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/community').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/reviews').then((r) =>
        r.ok ? r.json() : { reviews: [], totalReviews: 0, averageRating: '4.9' }
      ),
    ])
      .then(([prodData, commData, revData]) => {
        if (!mounted) return;
        if (Array.isArray(prodData)) {
          setProducts(prodData);
          if (prodData.length > 0) {
            setReviewProductId((prev) => prev || prodData[0].id);
          }
        }
        if (Array.isArray(commData)) {
          setCommunityPosts(commData);
        }
        if (revData && Array.isArray(revData.reviews)) {
          setReviewsData({
            reviews: revData.reviews,
            totalReviews: Number(revData.totalReviews) || revData.reviews.length,
            averageRating: String(revData.averageRating || '4.9'),
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !authToken) {
      navigate('/compte');
      return;
    }
    if (!reviewProductId) {
      showToast('Veuillez sélectionner un produit.', 'error');
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Votre commentaire doit contenir au moins 5 caractères.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${reviewProductId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Erreur lors de l'envoi de votre avis.", 'error');
        return;
      }
      showToast('Merci ! Votre avis a été publié.');
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
      await loadReviews();
    } catch {
      showToast("Impossible d'envoyer l'avis.", 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const displayedProducts = products
    .filter((p) => {
      if (activeTab === 'best') return p.isBestSeller || p.isFeatured;
      if (activeTab === 'new') return p.isNew;
      return p.oldPrice !== null && p.oldPrice > p.price;
    })
    .slice(0, 6);

  const filteredReviews = (
    ratingFilter === 0
      ? reviewsData.reviews
      : reviewsData.reviews.filter((r) => r.rating === ratingFilter)
  ).slice(0, 6);

  const whatsappAdvisorUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Bonjour TITECH, je souhaite parler à un conseiller pour choisir du matériel audiovisuel.'
  );

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-[#121C26] text-white border-b border-[#253445]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wider uppercase text-[#17C6EA]">
              {settings.heroBanner.eyebrow}
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[48px] leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              {settings.heroBanner.title}
            </h1>
            <p className="text-base text-white/75 leading-relaxed max-w-xl">
              {settings.heroBanner.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/catalogue')}
                className="px-6 py-3.5 rounded-lg bg-[#17C6EA] text-[#121C26] font-semibold text-sm inline-flex items-center gap-2 hover:bg-white hover:text-[#121C26] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{settings.heroBanner.ctaLabel || 'Découvrir nos produits'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={whatsappAdvisorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3.5 rounded-lg bg-[#1E2B38] text-white font-medium text-sm inline-flex items-center gap-2 border border-[#364A5F] hover:border-[#17C6EA]/60 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>Contacter un conseiller</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#253445] bg-[#1E2B38]">
              <SafeImage
                src={settings.heroBanner.imageUrl}
                alt="Équipement audiovisuel professionnel TITECH"
                className="w-full h-full object-cover"
                fallbackLabel="Studio Audiovisuel TITECH"
              />
            </div>
          </div>
        </div>

        {/* 4-column Value Strip */}
        <div className="border-t border-[#253445] bg-[#172330]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#17C6EA] shrink-0" />
              <div>
                <p className="font-semibold text-white">Matériel 100% neuf</p>
                <p className="text-xs text-white/60">Garantie constructeur &amp; facture</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-[#17C6EA] shrink-0" />
              <div>
                <p className="font-semibold text-white">Livraison Thiès &amp; Sénégal</p>
                <p className="text-xs text-white/60">Jour même à Thiès · 24h Dakar</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-[#17C6EA] shrink-0" />
              <div>
                <p className="font-semibold text-white">Conseil d'ingénieurs</p>
                <p className="text-xs text-white/60">Showroom Cité Ouvrière, Thiès</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-[#17C6EA] shrink-0" />
              <div>
                <p className="font-semibold text-white">Paiement adapté</p>
                <p className="text-xs text-white/60">Livraison · Wave · Orange · Free</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories Section (14 Categories) */}
      <section className="bg-[#F3F7FA] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26]">
                Nos catégories d'équipement
              </h2>
              <p className="text-sm text-[#364A5F]/85 mt-1">
                14 univers spécialisés pour la photo, le cinéma, le podcast et la scène.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="text-sm font-semibold text-[#0A91B1] inline-flex items-center gap-1.5 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Voir toutes les catégories</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {categories.map((cat) => {
              const IconComp = CATEGORY_ICON_MAP[cat.iconKey] || Camera;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/categorie/${cat.slug}`)}
                  className="group bg-white border border-[#E5E7EB] rounded-xl p-4 text-left flex flex-col justify-between gap-3 hover:border-[#17C6EA] hover:-translate-y-0.5 transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F3F7FA] text-[#364A5F] group-hover:bg-[#17C6EA] group-hover:text-[#121C26] flex items-center justify-center transition-colors">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <span className="font-display font-semibold text-xs sm:text-sm text-[#121C26] leading-snug line-clamp-2">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Curated Collections: Best Sellers / New Arrivals / Promotions */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26]">
                Sélection du studio
              </h2>
              <p className="text-sm text-[#364A5F]/85 mt-1">
                Matériel testé et approuvé par les créateurs et sociétés de production du Sénégal.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F3F7FA] rounded-lg border border-[#E5E7EB] self-start">
              {[
                { id: 'best', label: 'Meilleures ventes' },
                { id: 'new', label: 'Nouveautés' },
                { id: 'promo', label: 'Promotions' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as 'best' | 'new' | 'promo')}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#121C26] text-white'
                      : 'text-[#364A5F] hover:text-[#121C26]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-[#F3F7FA] rounded-xl h-96 animate-pulse border border-[#E5E7EB]"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() =>
                navigate(activeTab === 'promo' ? '/promotions' : '/catalogue')
              }
              className="px-6 py-3 rounded-lg border border-[#121C26] text-[#121C26] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#121C26] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Voir tout le catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Titech Community — Customers & Their Store Gear */}
      <section
        id="titech-community"
        className="bg-[#121C26] text-white border-t border-b border-[#253445]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#17C6EA]">
                Créateurs équipés par notre showroom
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1.5">
                Titech community
              </h2>
              <p className="text-sm text-white/70 mt-1.5 max-w-2xl">
                Photographes, réalisateurs, podcasteurs et télépilotes au Sénégal sur le terrain avec le matériel acquis chez TITECH.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                'Bonjour TITECH, je souhaite partager une photo de ma réalisation avec mon matériel TITECH pour la Titech community.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-lg bg-[#1E2B38] border border-[#364A5F] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:border-[#17C6EA] transition-colors whitespace-nowrap shrink-0 self-start"
            >
              <Camera className="w-4 h-4 text-[#17C6EA]" />
              <span>Partager votre setup</span>
            </a>
          </div>

          {communityPosts.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-[#1E2B38]/60 border border-[#253445] rounded-xl h-80 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {communityPosts.map((post) => (
                <article
                  key={post.id}
                  className="group bg-[#1A2633] border border-[#2B3D50] rounded-xl overflow-hidden flex flex-col hover:border-[#17C6EA]/75 transition-colors"
                >
                  <div className="aspect-[4/3] bg-[#1E2B38] overflow-hidden">
                    <SafeImage
                      src={post.imageUrl}
                      alt={`${post.customerName} avec ${post.productName || 'matériel TITECH'}`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackLabel={post.customerName}
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div>
                        <p className="font-display font-semibold text-sm text-white">
                          {post.customerName}
                        </p>
                        <p className="text-xs text-white/60 flex items-center gap-1.5 mt-0.5">
                          <span className="truncate">{post.customerRole}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <MapPin className="w-3 h-3 text-[#17C6EA]" />
                            {post.city}
                          </span>
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-white/80 leading-relaxed line-clamp-3">
                        “{post.caption}”
                      </p>
                    </div>

                    {post.productName && post.productSlug && (
                      <button
                        type="button"
                        onClick={() => navigate(`/produit/${post.productSlug}`)}
                        className="w-full p-2.5 rounded-lg bg-[#121C26] border border-[#364A5F]/60 hover:border-[#17C6EA] transition-colors flex items-center gap-3 text-left"
                      >
                        <div className="w-11 h-11 rounded-md bg-[#1E2B38] overflow-hidden shrink-0">
                          <SafeImage
                            src={post.productImages?.[0] || ''}
                            alt={post.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-[#17C6EA] uppercase tracking-wide truncate">
                            Équipement utilisé
                          </p>
                          <p className="text-xs font-semibold text-white truncate">
                            {post.productName}
                          </p>
                          {typeof post.productPrice === 'number' && (
                            <p className="text-[11px] font-mono text-white/70 tabular-nums">
                              {formatFCFA(post.productPrice)}
                            </p>
                          )}
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-white/60 shrink-0" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Avis des clients et leurs commentaires */}
      <section
        id="avis-clients"
        className="bg-white border-b border-[#E5E7EB]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#0A91B1]">
                Retours vérifiés
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26] mt-1">
                Avis des clients et leurs commentaires
              </h2>
              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-sm text-[#364A5F]">
                <div className="inline-flex items-center gap-1 text-[#121C26]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(Number(reviewsData.averageRating) || 5)
                          ? 'fill-[#17C6EA] text-[#17C6EA]'
                          : 'text-[#E5E7EB]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono font-bold text-[#121C26] tabular-nums">
                  {reviewsData.averageRating} / 5
                </span>
                <span className="text-[#364A5F]/40">·</span>
                <span className="text-[#364A5F]/80 tabular-nums">
                  {reviewsData.totalReviews} avis publiés
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F3F7FA] rounded-lg border border-[#E5E7EB]">
                {[
                  { value: 0, label: 'Tous' },
                  { value: 5, label: '5 ★' },
                  { value: 4, label: '4 ★' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRatingFilter(opt.value)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      ratingFilter === opt.value
                        ? 'bg-[#121C26] text-white'
                        : 'text-[#364A5F] hover:text-[#121C26]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="px-4 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#121C26] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>
                    {showReviewForm ? 'Fermer le formulaire' : 'Donner mon avis'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/compte')}
                  className="px-4 py-2 rounded-lg border border-[#121C26] text-[#121C26] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#121C26] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Se connecter pour commenter</span>
                </button>
              )}
            </div>
          </div>

          {showReviewForm && user && (
            <form
              onSubmit={handleSubmitReview}
              className="mb-8 p-6 rounded-xl bg-[#F3F7FA] border border-[#E5E7EB] space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121C26] mb-1.5">
                    Produit concerné
                  </label>
                  <select
                    value={reviewProductId}
                    onChange={(e) => setReviewProductId(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#E5E7EB] text-sm text-[#121C26]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121C26] mb-1.5">
                    Votre note
                  </label>
                  <div className="flex items-center gap-2 h-10">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1.5 rounded-md bg-white border border-[#E5E7EB] hover:border-[#17C6EA] transition-colors"
                        aria-label={`${star} étoiles`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#17C6EA] text-[#17C6EA]'
                              : 'text-[#364A5F]/25'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-mono font-semibold text-[#121C26] ml-2 tabular-nums">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121C26] mb-1.5">
                  Votre commentaire
                </label>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Partagez votre retour d'expérience sur la qualité, la livraison ou le conseil TITECH..."
                  className="w-full p-3 rounded-lg bg-white border border-[#E5E7EB] text-sm text-[#121C26]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#364A5F]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold hover:bg-[#121C26] hover:text-white transition-colors disabled:opacity-60"
                >
                  {submittingReview ? 'Publication...' : 'Publier mon avis'}
                </button>
              </div>
            </form>
          )}

          {filteredReviews.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#F3F7FA] border border-[#E5E7EB] text-center text-sm text-[#364A5F]/80">
              Aucun avis trouvé pour ce filtre de note.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#17C6EA]/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= rev.rating
                                ? 'fill-[#17C6EA] text-[#17C6EA]'
                                : 'text-[#364A5F]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-mono text-[#364A5F]/65 tabular-nums">
                        {formatDateFr(rev.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-[#364A5F] leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm text-[#121C26] truncate">
                        {rev.authorName}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/produit/${rev.productSlug}`)}
                        className="text-xs text-[#0A91B1] hover:underline truncate block max-w-full text-left font-medium"
                      >
                        {rev.productBrand} · {rev.productName}
                      </button>
                    </div>
                    {rev.productImages?.[0] && (
                      <button
                        type="button"
                        onClick={() => navigate(`/produit/${rev.productSlug}`)}
                        className="w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] overflow-hidden shrink-0"
                        title={rev.productName}
                      >
                        <SafeImage
                          src={rev.productImages[0]}
                          alt={rev.productName}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Partner Brands & Why Choose TITECH */}
      <section className="bg-[#F3F7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-14">
          {/* Partner Brands */}
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#364A5F]/70 text-center mb-6">
              Marques officielles distribuées chez TITECH
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PARTNER_BRANDS.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() =>
                    navigate(`/catalogue?brand=${encodeURIComponent(brand)}`)
                  }
                  className="h-14 rounded-lg bg-white border border-[#E5E7EB] font-display font-bold text-sm text-[#121C26] hover:border-[#17C6EA] hover:text-[#0A91B1] transition-colors flex items-center justify-center px-3"
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>

          {/* Why Choose TITECH */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26] [text-wrap:balance]">
                Pourquoi choisir TITECH à Thiès ?
              </h2>
              <p className="text-sm text-[#364A5F]/85 leading-relaxed">
                Nous accompagnons les réalisateurs, photographes, agences de communication, télévisions et studios de musique à travers tout le Sénégal avec un stock réel disponible sur place.
              </p>
            </div>

            <ul className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#121C26]">
              {[
                'Démonstration en showroom à Thiès avant achat',
                'Facturation professionnelle PDF avec garantie matérielle',
                'Support technique WhatsApp 6j/7 par des spécialistes AV',
                'Livraison sécurisée à Thiès, Dakar, Saint-Louis, Mbour & Ziguinchor',
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F3F7FA] border border-[#E5E7EB]"
                >
                  <Check className="w-4 h-4 text-[#0A91B1] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

