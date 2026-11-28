import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';
import {
  formatDateFr,
  formatFCFA,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../utils/format';
import { downloadInvoicePdf } from '../utils/invoicePdf';

const STEPS = [
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmée' },
  { key: 'preparing', label: 'En préparation' },
  { key: 'shipped', label: 'Expédiée' },
  { key: 'delivered', label: 'Livrée' },
];

export const TrackOrderPage: React.FC = () => {
  const { settings } = useStore();
  const params = new URLSearchParams(window.location.search);
  const initialOrder = params.get('order') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (num: string, contactInfo: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (contactInfo.trim()) qs.set('contact', contactInfo.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Commande introuvable.');
        return;
      }
      setOrder(data);
    } catch {
      setError('Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) {
      fetchOrder(initialOrder, '');
    }
  }, [initialOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(orderNumber, contact);
  };

  const currentStepIdx = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-[#121C26]">
          Suivi de commande
        </h1>
        <p className="text-sm text-[#364A5F]/75 mt-1">
          Consultez l’état d’avancement de votre commande TITECH et téléchargez votre facture PDF.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E7EB] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-[#364A5F] mb-1">
            Numéro de commande
          </label>
          <input
            required
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Ex: TT-2026-1001"
            className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] font-mono text-sm uppercase outline-none focus:border-[#17C6EA]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-semibold text-[#364A5F] mb-1">
            E-mail ou téléphone (optionnel)
          </label>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Vérification contact"
            className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#121C26] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Recherche...' : 'Rechercher'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#F3F7FA]">
            <div>
              <p className="text-xs text-[#364A5F]/65">
                Commande passée le {formatDateFr(order.createdAt)}
              </p>
              <h2 className="font-mono font-bold text-xl text-[#121C26] mt-0.5">
                {order.orderNumber}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  ORDER_STATUS_META[order.status]?.colorClass ||
                  'bg-[#F3F7FA] text-[#121C26]'
                }`}
              >
                {ORDER_STATUS_META[order.status]?.label || order.status}
              </span>
              <button
                type="button"
                onClick={() => downloadInvoicePdf(order, settings)}
                className="px-4 py-2 rounded-lg bg-[#121C26] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Facture PDF</span>
              </button>
            </div>
          </div>

          {order.status !== 'cancelled' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-2">
              {STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={step.key}
                    className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                      done
                        ? 'border-[#17C6EA] bg-[#17C6EA]/5 text-[#121C26] font-semibold'
                        : 'border-[#E5E7EB] text-[#364A5F]/50'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0A91B1] shrink-0" />
                    ) : idx === 3 ? (
                      <Truck className="w-4 h-4 shrink-0" />
                    ) : (
                      <Package className="w-4 h-4 shrink-0" />
                    )}
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#F3F7FA] rounded-xl p-5">
            <div>
              <p className="text-xs text-[#364A5F]/65">Destinataire</p>
              <p className="font-semibold text-[#121C26] mt-0.5">
                {order.customerName}
              </p>
              <p className="text-xs text-[#364A5F]/75">{order.customerPhone}</p>
            </div>
            <div>
              <p className="text-xs text-[#364A5F]/65">Adresse</p>
              <p className="font-semibold text-[#121C26] mt-0.5">
                {order.shippingAddress}
              </p>
              <p className="text-xs text-[#364A5F]/75">{order.city}</p>
            </div>
            <div>
              <p className="text-xs text-[#364A5F]/65">Paiement</p>
              <p className="font-semibold text-[#121C26] mt-0.5">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <p className="text-xs text-[#364A5F]/75">
                {PAYMENT_STATUS_LABELS[order.paymentStatus]}
              </p>
            </div>
          </div>

          {order.items && order.items.length > 0 && (
            <div className="divide-y divide-[#F3F7FA] text-sm">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between"
                >
                  <span>
                    {item.quantity} × {item.productName}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatFCFA(item.lineTotal)}
                  </span>
                </div>
              ))}
              <div className="pt-4 flex justify-between font-bold text-base">
                <span>Total TTC</span>
                <span className="font-mono text-[#0A91B1] tabular-nums">
                  {formatFCFA(order.total)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
