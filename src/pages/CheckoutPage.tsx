import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Printer,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  DELIVERY_METHOD_LABELS,
  formatFCFA,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';
import { downloadInvoicePdf } from '../utils/invoicePdf';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    clearCart,
    settings,
    user,
    authToken,
    navigate,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || 'Thiès');
  const [deliveryMethod, setDeliveryMethod] = useState('standard_thies');
  const [paymentMethod, setPaymentMethod] = useState<
    'cash_on_delivery' | 'wave' | 'orange_money' | 'free_money'
  >('cash_on_delivery');
  const [notes, setNotes] = useState('');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
    discountAmount: number;
  } | null>(null);
  const [promoError, setPromoError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [gatewayRedirectUrl, setGatewayRedirectUrl] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.fullName || '');
      if (!customerPhone) setCustomerPhone(user.phone || '');
      if (!customerEmail) setCustomerEmail(user.email || '');
      if (!shippingAddress) setShippingAddress(user.address || '');
      if (user.city) setCity(user.city);
    }
  }, [user]);

  const baseShippingFee =
    settings.shippingFees?.[deliveryMethod] ?? 2000;
  const shippingFee =
    cartSubtotal >= 500000 &&
    ['pickup_thies', 'standard_thies', 'express_dakar'].includes(deliveryMethod)
      ? 0
      : baseShippingFee;

  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const totalAmount = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  const handleApplyPromo = async () => {
    setPromoError('');
    if (!promoInput.trim()) return;
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: promoInput.trim(),
          subtotal: cartSubtotal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedPromo(null);
        setPromoError(data.error || 'Code promo invalide.');
        return;
      }
      setAppliedPromo(data);
      showToast(`Code ${data.code} appliqué (-${data.discountPercent}%).`);
    } catch {
      setPromoError('Impossible de vérifier le code promo.');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          city,
          deliveryMethod,
          paymentMethod,
          promoCode: appliedPromo?.code || '',
          notes,
          items: cart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Impossible de valider la commande.');
        showToast(data.error || 'Erreur de validation.', 'error');
        return;
      }

      setConfirmedOrder(data.order);
      setGatewayRedirectUrl(data.redirectUrl || null);
      clearCart();
      showToast(`Commande ${data.order.orderNumber} enregistrée.`);
    } catch {
      setCheckoutError('Erreur réseau lors de la soumission.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const whatsappOrderUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      buildOrderWhatsAppMessage(confirmedOrder)
    );

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 pb-6 border-b border-[#F3F7FA]">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0A91B1]">
                Confirmation de commande
              </p>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#121C26] mt-1">
                Commande {confirmedOrder.orderNumber}
              </h1>
              <p className="text-sm text-[#364A5F]/80 mt-1">
                Merci {confirmedOrder.customerName}. Votre commande a bien été enregistrée dans notre système à Thiès.
              </p>
            </div>
          </div>

          {gatewayRedirectUrl && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm text-[#121C26]">
                  Finaliser votre paiement {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                </p>
                <p className="text-xs text-[#364A5F]/80 mt-0.5">
                  Cliquez ci-contre pour ouvrir l’interface officielle du prestataire de paiement.
                </p>
              </div>
              <a
                href={gatewayRedirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Payer maintenant</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F3F7FA] rounded-xl p-5">
            <div>
              <p className="text-xs font-semibold text-[#364A5F]/65 uppercase">
                Livraison
              </p>
              <p className="font-semibold text-[#121C26] mt-1">
                {confirmedOrder.shippingAddress}, {confirmedOrder.city}
              </p>
              <p className="text-xs text-[#364A5F]/75 mt-0.5">
                {DELIVERY_METHOD_LABELS[confirmedOrder.deliveryMethod] ||
                  confirmedOrder.deliveryMethod}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#364A5F]/65 uppercase">
                Paiement &amp; Total
              </p>
              <p className="font-semibold text-[#121C26] mt-1">
                {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
              </p>
              <p className="font-mono font-bold text-base text-[#0A91B1] tabular-nums mt-0.5">
                {formatFCFA(confirmedOrder.total)}
              </p>
            </div>
          </div>

          {confirmedOrder.items && confirmedOrder.items.length > 0 && (
            <div className="divide-y divide-[#F3F7FA] text-sm">
              {confirmedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-[#121C26]">
                      {item.quantity} × {item.productName}
                    </p>
                    <p className="text-xs font-mono text-[#364A5F]/60">
                      Réf. {item.productSku}
                    </p>
                  </div>
                  <p className="font-mono font-semibold text-[#121C26] tabular-nums">
                    {formatFCFA(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-4 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => downloadInvoicePdf(confirmedOrder, settings)}
              className="px-5 py-3 rounded-lg bg-[#121C26] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger la facture PDF</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-3 rounded-lg border border-[#E5E7EB] text-[#121C26] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#F3F7FA]"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer</span>
            </button>

            <a
              href={whatsappOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-lg bg-[#F3F7FA] border border-[#E5E7EB] text-[#121C26] text-sm font-semibold inline-flex items-center gap-2 hover:border-[#25D366]"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span>Envoyer sur WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/suivi?order=${encodeURIComponent(confirmedOrder.orderNumber)}`
                )
              }
              className="px-4 py-3 rounded-lg text-[#0A91B1] text-sm font-semibold hover:underline"
            >
              Suivre ma commande
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#121C26] mb-3">
          Votre panier est actuellement vide
        </h1>
        <p className="text-sm text-[#364A5F]/75 mb-6">
          Ajoutez du matériel audiovisuel avant de procéder au paiement.
        </p>
        <button
          type="button"
          onClick={() => navigate('/catalogue')}
          className="px-6 py-3 rounded-lg bg-[#121C26] text-white text-sm font-semibold hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
        >
          Explorer le catalogue
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-bold text-3xl text-[#121C26] mb-8">
        Finaliser la commande
      </h1>

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              1. Coordonnées &amp; Livraison
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                  Nom et prénom *
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Moussa Diop"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                  Numéro de téléphone *
                </label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+221 77 000 00 00"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                  Adresse e-mail *
                </label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="vous@exemple.sn"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                  Ville *
                </label>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Thiès, Dakar, Mbour, Saint-Louis..."
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Adresse complète de livraison *
              </label>
              <input
                required
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Quartier, rue, repère..."
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1.5">
                Instructions complémentaires (optionnel)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Appeler avant passage, besoin de facture entreprise..."
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              2. Mode de livraison
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(DELIVERY_METHOD_LABELS).map(([key, label]) => {
                const fee =
                  cartSubtotal >= 500000 &&
                  ['pickup_thies', 'standard_thies', 'express_dakar'].includes(key)
                    ? 0
                    : settings.shippingFees?.[key] ?? 2000;
                return (
                  <label
                    key={key}
                    className={`p-4 rounded-xl border cursor-pointer flex items-start justify-between gap-3 transition-colors ${
                      deliveryMethod === key
                        ? 'border-[#17C6EA] bg-[#17C6EA]/5'
                        : 'border-[#E5E7EB] hover:border-[#121C26]/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value={key}
                        checked={deliveryMethod === key}
                        onChange={() => setDeliveryMethod(key)}
                        className="mt-1 text-[#0A91B1]"
                      />
                      <span className="text-sm font-medium text-[#121C26]">
                        {label}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#121C26] whitespace-nowrap tabular-nums">
                      {fee === 0 ? 'Gratuit' : formatFCFA(fee)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#121C26]">
              3. Moyen de paiement (Sénégal)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'cash_on_delivery',
                    title: 'Paiement à la livraison',
                    desc: 'Réglez en espèces ou mobile à la réception.',
                  },
                  {
                    id: 'wave',
                    title: 'Wave',
                    desc: 'Session officielle Wave Business XOF.',
                  },
                  {
                    id: 'orange_money',
                    title: 'Orange Money',
                    desc: 'Passerelle officielle Orange Money Sénégal.',
                  },
                  {
                    id: 'free_money',
                    title: 'Free Money',
                    desc: 'Paiement sécurisé Free Money / PayTech.',
                  },
                ] as const
              )
                .filter((m) => settings.paymentMethods?.[m.id] !== false)
                .map((m) => (
                  <label
                    key={m.id}
                    className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 transition-colors ${
                      paymentMethod === m.id
                        ? 'border-[#17C6EA] bg-[#17C6EA]/5'
                        : 'border-[#E5E7EB] hover:border-[#121C26]/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={m.id}
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="mt-1 text-[#0A91B1]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#121C26]">
                        {m.title}
                      </p>
                      <p className="text-xs text-[#364A5F]/70 mt-0.5">{m.desc}</p>
                    </div>
                  </label>
                ))}
            </div>

            {checkoutError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Action requise pour ce paiement</p>
                  <p className="text-xs mt-1 leading-relaxed">{checkoutError}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display font-semibold text-lg text-[#121C26]">
            Récapitulatif
          </h2>

          <div className="divide-y divide-[#F3F7FA] max-h-72 overflow-y-auto pr-1">
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="py-3 flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-[#F3F7FA] overflow-hidden shrink-0">
                  <SafeImage
                    src={product.imagesJson?.[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#121C26] truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-[#364A5F]/65 tabular-nums">
                    Qté : {quantity} × {formatFCFA(product.price)}
                  </p>
                </div>
                <p className="font-mono font-semibold text-sm text-[#121C26] tabular-nums">
                  {formatFCFA(product.price * quantity)}
                </p>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="pt-3 border-t border-[#F3F7FA] space-y-2">
            <label className="block text-xs font-semibold text-[#364A5F]">
              Code promotionnel (ex: TITECH10)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#364A5F]/40 absolute left-3 top-3" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Code promo"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E5E7EB] text-sm uppercase font-mono outline-none focus:border-[#17C6EA]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                className="h-10 px-4 rounded-lg bg-[#F3F7FA] text-[#121C26] text-xs font-semibold hover:bg-[#121C26] hover:text-white transition-colors"
              >
                Appliquer
              </button>
            </div>
            {promoError && <p className="text-xs text-red-600">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs text-[#0A91B1] font-medium">
                Code {appliedPromo.code} appliqué (-{appliedPromo.discountPercent}%)
              </p>
            )}
          </div>

          {/* Totals */}
          <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#364A5F]/75">Sous-total</span>
              <span className="font-mono tabular-nums">
                {formatFCFA(cartSubtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#0A91B1]">
                <span>Remise ({appliedPromo?.code})</span>
                <span className="font-mono tabular-nums">
                  -{formatFCFA(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#364A5F]/75">Frais de livraison</span>
              <span className="font-mono tabular-nums">
                {shippingFee === 0 ? 'Gratuit' : formatFCFA(shippingFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
              <span className="font-display font-bold text-base text-[#121C26]">
                Total TTC
              </span>
              <span className="font-mono font-bold text-xl text-[#121C26] tabular-nums">
                {formatFCFA(totalAmount)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-[#17C6EA] text-[#121C26] font-semibold text-sm hover:bg-[#121C26] transition-colors disabled:opacity-50"
          >
            {submitting ? 'Traitement en cours...' : 'Confirmer la commande'}
          </button>

          <p className="text-xs text-[#364A5F]/65 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0A91B1]" />
            <span>Transaction vérifiée &amp; facture PDF générée</span>
          </p>
        </aside>
      </form>
    </div>
  );
};
