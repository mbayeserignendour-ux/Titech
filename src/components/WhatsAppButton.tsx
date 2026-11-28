import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../utils/format';

export const WhatsAppButton: React.FC = () => {
  const { settings, path } = useStore();
  if (path.startsWith('/admin')) return null;

  const url = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Bonjour TITECH, je souhaite des conseils sur votre matériel audiovisuel.'
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter TITECH sur WhatsApp"
      className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#121C26] text-white border border-[#364A5F] shadow-lg hover:bg-[#17C6EA] hover:text-[#121C26] hover:border-[#17C6EA] transition-colors"
    >
      <MessageCircle className="w-5 h-5 text-[#25D366]" />
      <span className="hidden sm:inline text-sm font-semibold whitespace-nowrap">
        Conseiller WhatsApp
      </span>
    </a>
  );
};
