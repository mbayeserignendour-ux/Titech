import { jsPDF } from 'jspdf';
import type { Order, StoreSettings } from '../types';
import {
  DELIVERY_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from './format';

function pdfMoney(amount: number): string {
  return `${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function downloadInvoicePdf(order: Order, settings: StoreSettings) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // Header Bar (#121C26 — Deep TiTech Slate Navy)
  doc.setFillColor(18, 28, 38);
  doc.rect(0, 0, 210, 38, 'F');

  // TiTech Cyan accent stripe (#17C6EA)
  doc.setFillColor(23, 198, 234);
  doc.rect(0, 38, 210, 1.5, 'F');

  // TITECH Logo text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(settings.storeName || 'TITECH', 16, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 196, 208);
  doc.text('MATERIEL AUDIOVISUEL & STUDIO PROFESSIONNEL', 16, 24.5);
  doc.text(
    `${settings.address} | ${settings.phone} | ${settings.email}`,
    16,
    30.5
  );

  // Invoice Title on Right
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FACTURE', 194, 17, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`N° ${order.orderNumber}`, 194, 24, { align: 'right' });
  doc.text(
    `Date : ${new Date(order.createdAt).toLocaleDateString('fr-FR')}`,
    194,
    30,
    { align: 'right' }
  );

  // Client & Delivery Block
  let y = 52;
  doc.setTextColor(16, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('FACTURER A :', 16, y);
  doc.text('LIVRAISON & PAIEMENT :', 112, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 60, 70);
  y += 6;
  doc.text(order.customerName, 16, y);
  doc.text(
    `Mode : ${DELIVERY_METHOD_LABELS[order.deliveryMethod] || order.deliveryMethod}`,
    112,
    y
  );

  y += 5.5;
  doc.text(`Tél : ${order.customerPhone}`, 16, y);
  doc.text(
    `Paiement : ${PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}`,
    112,
    y
  );

  y += 5.5;
  doc.text(`Email : ${order.customerEmail}`, 16, y);
  doc.text(
    `Statut : ${PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}`,
    112,
    y
  );

  y += 5.5;
  doc.text(`Adresse : ${order.shippingAddress}, ${order.city}`, 16, y);

  // Table Header
  y += 14;
  doc.setFillColor(244, 245, 247);
  doc.rect(16, y, 178, 9, 'F');
  doc.setTextColor(16, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('REF.', 19, y + 6);
  doc.text('DESIGNATION', 46, y + 6);
  doc.text('QTE', 128, y + 6, { align: 'right' });
  doc.text('P.U.', 158, y + 6, { align: 'right' });
  doc.text('TOTAL', 191, y + 6, { align: 'right' });

  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  const items = order.items || [];
  for (const item of items) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setTextColor(90, 95, 105);
    doc.text(item.productSku.slice(0, 14), 19, y);
    doc.setTextColor(16, 17, 20);
    const nameLines = doc.splitTextToSize(item.productName, 74);
    doc.text(nameLines, 46, y);
    doc.text(String(item.quantity), 128, y, { align: 'right' });
    doc.text(pdfMoney(item.unitPrice), 158, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(pdfMoney(item.lineTotal), 191, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    const rowHeight = Math.max(8, nameLines.length * 4.5 + 3);
    doc.setDrawColor(232, 234, 238);
    doc.line(16, y + rowHeight - 3, 194, y + rowHeight - 3);
    y += rowHeight;
  }

  // Totals Summary Box
  y += 6;
  const summaryX = 122;
  doc.setFontSize(9.5);
  doc.setTextColor(75, 80, 90);
  doc.text('Sous-total :', summaryX, y);
  doc.setTextColor(16, 17, 20);
  doc.text(pdfMoney(order.subtotal), 191, y, { align: 'right' });

  if (order.discountAmount > 0) {
    y += 6;
    doc.setTextColor(10, 145, 177);
    doc.text(`Remise (${order.promoCode || 'PROMO'}) :`, summaryX, y);
    doc.text(`-${pdfMoney(order.discountAmount)}`, 191, y, { align: 'right' });
  }

  y += 6;
  doc.setTextColor(75, 80, 90);
  doc.text('Frais de livraison :', summaryX, y);
  doc.setTextColor(18, 28, 38);
  doc.text(
    order.shippingFee === 0 ? 'Gratuit' : pdfMoney(order.shippingFee),
    191,
    y,
    { align: 'right' }
  );

  y += 5;
  doc.setFillColor(18, 28, 38);
  doc.rect(summaryX - 4, y, 76, 11, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('TOTAL TTC :', summaryX, y + 7.2);
  doc.text(pdfMoney(order.total), 191, y + 7.2, { align: 'right' });

  // Footer
  doc.setTextColor(120, 125, 135);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'Merci pour votre confiance. Garantie materielle officielle TITECH — Thiès, Sénégal.',
    105,
    280,
    { align: 'center' }
  );

  doc.save(`Facture_TITECH_${order.orderNumber}.pdf`);
}
