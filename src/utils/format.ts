import type { Order } from '../types';

export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

export function formatDateFr(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; colorClass: string }
> = {
  pending: {
    label: 'En attente',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Confirmée',
    colorClass: 'bg-cyan-50 text-[#0A91B1] border-cyan-200',
  },
  preparing: {
    label: 'En préparation',
    colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  shipped: {
    label: 'Expédiée',
    colorClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  delivered: {
    label: 'Livrée',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Annulée',
    colorClass: 'bg-red-50 text-red-700 border-red-200',
  },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash_on_delivery: 'Paiement à la livraison',
  wave: 'Wave Mobile Money',
  orange_money: 'Orange Money',
  free_money: 'Free Money',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'À régler à la livraison',
  awaiting_gateway: 'En attente de validation mobile',
  paid: 'Payée',
  failed: 'Échouée',
};

export const DELIVERY_METHOD_LABELS: Record<string, string> = {
  pickup_thies: 'Retrait en boutique (Thiès — Gratuit)',
  standard_thies: 'Livraison Thiès (Jour même)',
  express_dakar: 'Livraison Express Dakar (24h)',
  national_senegal: 'Livraison Régions du Sénégal (48h)',
};

export function cleanWhatsAppDigits(num: string): string {
  return num.replace(/[^0-9]/g, '') || '221784406856';
}

export function buildWhatsAppUrl(phoneNumber: string, text: string): string {
  const clean = cleanWhatsAppDigits(phoneNumber);
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

export function buildOrderWhatsAppMessage(order: Order): string {
  const lines = [
    `Bonjour TITECH, je souhaite confirmer ma commande *${order.orderNumber}* :`,
    `• Client : ${order.customerName} (${order.customerPhone})`,
    `• Adresse : ${order.shippingAddress}, ${order.city}`,
    `• Paiement : ${PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}`,
  ];
  if (order.items && order.items.length > 0) {
    lines.push('• Articles :');
    for (const item of order.items) {
      lines.push(
        `  - ${item.quantity}x ${item.productName} (${formatFCFA(item.lineTotal)})`
      );
    }
  }
  lines.push(`*Total TTC : ${formatFCFA(order.total)}*`);
  return lines.join('\n');
}
