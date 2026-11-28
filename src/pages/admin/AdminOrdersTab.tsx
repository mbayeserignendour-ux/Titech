import React, { useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Order } from '../../types';
import {
  DELIVERY_METHOD_LABELS,
  formatDateFr,
  formatFCFA,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../utils/format';
import { downloadInvoicePdf } from '../../utils/invoicePdf';

interface AdminOrdersTabProps {
  orders: Order[];
  onRefresh: () => Promise<void>;
}

const ALL_STATUSES = [
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmée' },
  { key: 'preparing', label: 'En préparation' },
  { key: 'shipped', label: 'Expédiée' },
  { key: 'delivered', label: 'Livrée' },
  { key: 'cancelled', label: 'Annulée' },
];

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  onRefresh,
}) => {
  const { authToken, settings, showToast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filtered = orders.filter((o) => {
    const matchesQ =
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search);
    const matchesStatus = !statusFilter || o.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const handleStatusChange = async (orderId: number, nextStatus: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Erreur');
      showToast('Statut de commande mis à jour.');
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: nextStatus });
      }
      await onRefresh();
    } catch {
      showToast('Impossible de modifier le statut.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#364A5F]/45 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="N° commande, client, téléphone..."
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-lg bg-white border border-[#E5E7EB] text-sm font-medium"
        >
          <option value="">Tous les statuts</option>
          {ALL_STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7FA] text-xs font-semibold text-[#364A5F] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-3 px-4">Commande</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Paiement</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F7FA]">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F3F7FA]/50">
                  <td className="py-3 px-4">
                    <p className="font-mono font-semibold text-[#121C26]">
                      {o.orderNumber}
                    </p>
                    <p className="text-xs text-[#364A5F]/60">
                      {formatDateFr(o.createdAt)}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#121C26]">{o.customerName}</p>
                    <p className="text-xs text-[#364A5F]/65">
                      {o.city} · {o.customerPhone}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-medium text-[#121C26]">
                      {PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod}
                    </p>
                    <p className="text-[#364A5F]/60">
                      {PAYMENT_STATUS_LABELS[o.paymentStatus] || o.paymentStatus}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-[#121C26] tabular-nums">
                    {formatFCFA(o.total)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-semibold ${
                        ORDER_STATUS_META[o.status]?.colorClass || ''
                      }`}
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        title="Détails"
                        className="p-2 rounded-lg text-[#121C26] hover:bg-[#F3F7FA]"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadInvoicePdf(o, settings)}
                        title="Facture PDF"
                        className="p-2 rounded-lg text-[#0A91B1] hover:bg-blue-50"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#121C26]/60 p-4">
          <div className="bg-white rounded-xl border border-[#E5E7EB] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <div>
                <h2 className="font-mono font-bold text-lg text-[#121C26]">
                  Commande {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#364A5F]/65">
                  {formatDateFr(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg hover:bg-[#F3F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F3F7FA] rounded-xl p-4">
                <div>
                  <p className="text-xs font-semibold text-[#364A5F]/60">
                    Client
                  </p>
                  <p className="font-semibold text-[#121C26]">
                    {selectedOrder.customerName}
                  </p>
                  <p className="text-xs">{selectedOrder.customerPhone}</p>
                  <p className="text-xs">{selectedOrder.customerEmail}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#364A5F]/60">
                    Livraison
                  </p>
                  <p className="font-semibold text-[#121C26]">
                    {selectedOrder.shippingAddress}, {selectedOrder.city}
                  </p>
                  <p className="text-xs">
                    {DELIVERY_METHOD_LABELS[selectedOrder.deliveryMethod] ||
                      selectedOrder.deliveryMethod}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#F3F7FA]">
                {(selectedOrder.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium text-[#121C26]">
                        {item.quantity} × {item.productName}
                      </p>
                      <p className="text-xs font-mono text-[#364A5F]/60">
                        {item.productSku} · {formatFCFA(item.unitPrice)} / u
                      </p>
                    </div>
                    <p className="font-mono font-semibold tabular-nums">
                      {formatFCFA(item.lineTotal)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span>Sous-total</span>
                  <span className="font-mono tabular-nums">
                    {formatFCFA(selectedOrder.subtotal)}
                  </span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#0A91B1]">
                    <span>Remise ({selectedOrder.promoCode})</span>
                    <span className="font-mono tabular-nums">
                      -{formatFCFA(selectedOrder.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Livraison</span>
                  <span className="font-mono tabular-nums">
                    {formatFCFA(selectedOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-[#F3F7FA]">
                  <span>Total TTC</span>
                  <span className="font-mono text-[#0A91B1] tabular-nums">
                    {formatFCFA(selectedOrder.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedOrder.id, 'confirmed')}
                  className="px-3.5 py-2 rounded-lg bg-[#17C6EA] text-[#121C26] text-xs font-semibold"
                >
                  Confirmer
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedOrder.id, 'delivered')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Marquer livrée
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedOrder.id, 'cancelled')}
                  className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => downloadInvoicePdf(selectedOrder, settings)}
                  className="ml-auto px-4 py-2 rounded-lg bg-[#121C26] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Facture PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
