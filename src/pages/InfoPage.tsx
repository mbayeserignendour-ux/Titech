import React from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatFCFA } from '../utils/format';

interface InfoPageProps {
  page: 'about' | 'contact';
}

export const InfoPage: React.FC<InfoPageProps> = ({ page }) => {
  const { settings, navigate } = useStore();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Bonjour TITECH, je souhaite visiter votre boutique à Thiès ou obtenir un devis.'
  );

  if (page === 'about') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0A91B1]">
            À propos de TITECH
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#121C26] [text-wrap:balance]">
            Votre partenaire de référence en matériel audiovisuel à Thiès et partout au Sénégal.
          </h1>
          <p className="text-base text-[#364A5F]/80 leading-relaxed max-w-3xl">
            Implantée au cœur de Thiès, la boutique TITECH équipe les créateurs de contenu, photographes, cinéastes, télévisions, studios d’enregistrement et entreprises avec du matériel neuf certifié d’origine.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              Conseil technique sur place
            </h2>
            <p className="text-sm text-[#364A5F]/75">
              Testez les boîtiers, microphones, projecteurs LED et stabilisateurs directement dans notre showroom de Thiès avant achat.
            </p>
          </div>
          <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              Facturation &amp; Garantie
            </h2>
            <p className="text-sm text-[#364A5F]/75">
              Chaque commande inclut une facture PDF officielle en FCFA et une garantie matérielle constructeur.
            </p>
          </div>
          <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              Expédition nationale
            </h2>
            <p className="text-sm text-[#364A5F]/75">
              {settings.deliveryInfo}
            </p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => navigate('/catalogue')}
            className="px-6 py-3 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
          >
            Parcourir notre catalogue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0A91B1]">
          Showroom &amp; Support
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#121C26] mt-1">
          Contacter TITECH à Thiès
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display font-semibold text-lg text-[#121C26]">
            Coordonnées de la boutique
          </h2>
          <div className="space-y-4 text-sm text-[#364A5F]">
            <p className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0A91B1] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#0A91B1] shrink-0" />
              <span className="tabular-nums font-semibold">{settings.phone}</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-[#0A91B1] shrink-0" />
              <span>{settings.email}</span>
            </p>
            <p className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#0A91B1] shrink-0" />
              <span>{settings.openingHours}</span>
            </p>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-lg bg-[#121C26] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366]" />
            <span>Discuter avec un conseiller sur WhatsApp</span>
          </a>
        </div>

        <div className="bg-[#F3F7FA] border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-lg text-[#121C26] inline-flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#0A91B1]" />
            <span>Tarifs &amp; délais de livraison</span>
          </h2>
          <p className="text-sm text-[#364A5F]/80">{settings.deliveryInfo}</p>
          <dl className="divide-y divide-[#E5E7EB] text-sm pt-2">
            <div className="py-2.5 flex justify-between">
              <span>Retrait en boutique (Thiès)</span>
              <span className="font-mono font-semibold tabular-nums">Gratuit</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span>Livraison Thiès (Jour même)</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatFCFA(settings.shippingFees.standard_thies)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span>Express Dakar (24h)</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatFCFA(settings.shippingFees.express_dakar)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span>Autres régions du Sénégal (48h)</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatFCFA(settings.shippingFees.national_senegal)}
              </span>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};
