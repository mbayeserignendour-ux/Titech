import React, { useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TitechLogo } from './TitechLogo';

export const Footer: React.FC = () => {
  const { settings, categories, navigate, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      showToast(data.message || 'Inscription confirmée !');
      setEmail('');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="no-print bg-[#121C26] text-white border-t border-[#253445]">
      {/* Newsletter Band */}
      <div className="border-b border-[#253445]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display font-bold text-2xl text-white mb-1.5">
              Restez informé des arrivages &amp; offres studio
            </h2>
            <p className="text-sm text-white/70">
              Recevez nos nouveaux équipements audiovisuels disponibles à Thiès et nos remises exclusives.
            </p>
          </div>
          <form
            onSubmit={handleNewsletter}
            className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Votre adresse e-mail"
              aria-label="Adresse e-mail pour la newsletter"
              className="h-12 px-4 rounded-lg bg-[#1E2B38] border border-[#364A5F] text-sm text-white placeholder:text-white/45 focus:border-[#17C6EA] outline-none sm:w-72"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-12 px-6 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-white hover:text-[#121C26] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <span>{submitting ? 'Envoi...' : "S'inscrire"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <TitechLogo variant="light" size="md" />
          <p className="text-sm text-white/70 leading-relaxed">
            {settings.tagline}. Vente de matériel photo, cinéma, sonorisation, éclairage et studio avec garantie constructeur.
          </p>
          <div className="space-y-2 text-sm text-white/80 pt-2">
            <p className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#17C6EA] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#17C6EA] shrink-0" />
              <span className="tabular-nums">{settings.phone}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#17C6EA] shrink-0" />
              <span>{settings.email}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#17C6EA] shrink-0" />
              <span>{settings.openingHours}</span>
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm text-white mb-4">
            Catégories principales
          </h3>
          <ul className="space-y-2.5 text-sm text-white/70">
            {categories.slice(0, 7).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/categorie/${cat.slug}`)}
                  className="hover:text-white transition-colors text-left"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm text-white mb-4">
            Navigation &amp; Services
          </h3>
          <ul className="space-y-2.5 text-sm text-white/70">
            <li>
              <button
                type="button"
                onClick={() => navigate('/catalogue')}
                className="hover:text-white transition-colors"
              >
                Tout le catalogue
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/promotions')}
                className="hover:text-white transition-colors"
              >
                Offres &amp; Promotions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/suivi')}
                className="hover:text-white transition-colors"
              >
                Suivi de commande
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/compte')}
                className="hover:text-white transition-colors"
              >
                Espace client
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/a-propos')}
                className="hover:text-white transition-colors"
              >
                À propos de TITECH
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="hover:text-white transition-colors"
              >
                Contact &amp; Showroom Thiès
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="text-white/50 hover:text-white transition-colors"
              >
                Administration boutique
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-display font-semibold text-sm text-white mb-4">
            Paiements &amp; Réseaux
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            {settings.deliveryInfo}
          </p>
          <div className="text-xs text-white/80 space-y-1.5 pt-1">
            <p className="font-semibold text-white">Moyens acceptés au Sénégal :</p>
            <p className="text-white/70">
              Paiement à la livraison · Wave · Orange Money · Free Money
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2 text-xs font-medium text-white/75">
            {settings.socialLinks?.instagram && (
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#17C6EA] transition-colors"
              >
                Instagram
              </a>
            )}
            {settings.socialLinks?.facebook && (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#17C6EA] transition-colors"
              >
                Facebook
              </a>
            )}
            {settings.socialLinks?.youtube && (
              <a
                href={settings.socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#17C6EA] transition-colors"
              >
                YouTube
              </a>
            )}
            {settings.socialLinks?.tiktok && (
              <a
                href={settings.socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#17C6EA] transition-colors"
              >
                TikTok
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#253445]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/55">
          <p>© {new Date().getFullYear()} TITECH Sénégal. Tous droits réservés.</p>
          <p>Thiès, Sénégal · Devise officielle : {settings.currency}</p>
        </div>
      </div>
    </footer>
  );
};
