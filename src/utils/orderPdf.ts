import { jsPDF } from 'jspdf';
import { ORDER_STAGES, type AdminOrderRecord } from '../../shared/catalog';
import { formatDateTime } from './format';

const PAYMENT_LABELS: Record<string, string> = {
  upi: 'UPI / QR',
  card: 'Card',
  netbanking: 'Net Banking',
  cod: 'Cash on Delivery',
};

function formatRs(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-IN')}`;
}

function getStageLabel(status: string): string {
  return ORDER_STAGES.find((s) => s.status === status)?.label ?? status;
}

function sanitizePdfText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/₹/g, 'Rs. ')
    .replace(/•/g, '*')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();
}

function drawHeaderBand(doc: jsPDF, subtitle: string): void {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(74, 31, 36);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setDrawColor(216, 190, 148);
  doc.setLineWidth(0.7);
  doc.line(14, 28, pageW - 14, 28);

  doc.setTextColor(250, 249, 246);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SWEET CRUMBS BY SADHANA', 14, 13);

  doc.setTextColor(216, 190, 148);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(subtitle, 14, 21);

  doc.setTextColor(240, 232, 224);
  doc.setFontSize(8);
  doc.text('100% Pure Veg  |  Freshly Made After Order', pageW - 14, 21, { align: 'right' });
}

export function downloadOrderPdf(order: AdminOrderRecord): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 38;

  drawHeaderBand(doc, `Order Invoice / Receipt  •  ${order.orderId}`);

  // Meta strip
  doc.setFillColor(247, 239, 226);
  doc.setDrawColor(228, 224, 216);
  doc.roundedRect(14, y - 4, pageW - 28, 18, 2, 2, 'FD');

  doc.setTextColor(74, 31, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Order ID: ${order.orderId}`, 18, y + 3);
  doc.text(`Status: ${getStageLabel(order.status)}`, pageW - 18, y + 3, { align: 'right' });

  doc.setTextColor(87, 83, 78);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Placed: ${sanitizePdfText(formatDateTime(order.createdAt))}`, 18, y + 9.5);
  doc.text(`Slot: ${sanitizePdfText(order.deliverySlot)}`, pageW - 18, y + 9.5, { align: 'right' });

  y += 24;

  // Customer & Address Box
  doc.setTextColor(28, 25, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Customer & Delivery Address', 14, y);
  doc.setDrawColor(216, 190, 148);
  doc.setLineWidth(0.35);
  doc.line(14, y + 2, pageW - 14, y + 2);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(sanitizePdfText(order.customerName), 14, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Mobile: ${sanitizePdfText(order.phone)}`, pageW - 14, y, { align: 'right' });
  y += 5.5;

  if (order.email) {
    doc.setTextColor(87, 83, 78);
    doc.setFontSize(8.8);
    doc.text(`Email: ${sanitizePdfText(order.email)}`, 14, y);
    y += 5;
  }

  doc.setTextColor(28, 25, 23);
  doc.setFontSize(9);
  const fullAddr = [
    order.address,
    order.landmark ? `Landmark: ${order.landmark}` : '',
    `${order.city} - ${order.pincode}`,
  ]
    .filter(Boolean)
    .map(sanitizePdfText)
    .join(', ');
  const addrLines = doc.splitTextToSize(fullAddr, pageW - 28) as string[];
  doc.text(addrLines, 14, y);
  y += addrLines.length * 4.8 + 2;

  if (order.deliveryNote) {
    doc.setTextColor(87, 83, 78);
    doc.setFontSize(8.5);
    const noteLines = doc.splitTextToSize(
      `Delivery Note: ${sanitizePdfText(order.deliveryNote)}`,
      pageW - 28
    ) as string[];
    doc.text(noteLines, 14, y);
    y += noteLines.length * 4.5 + 2;
  }

  y += 5;

  // Items Table
  doc.setTextColor(28, 25, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Ordered Items', 14, y);
  y += 4;

  doc.setFillColor(243, 241, 236);
  doc.rect(14, y, pageW - 28, 8, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  doc.text('Item', 17, y + 5.5);
  doc.text('Size / Pack', 102, y + 5.5);
  doc.text('Qty', 142, y + 5.5, { align: 'right' });
  doc.text('Amount', pageW - 17, y + 5.5, { align: 'right' });
  y += 12;

  doc.setTextColor(28, 25, 23);
  doc.setFontSize(9);
  for (const item of order.items) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    const nameLines = doc.splitTextToSize(sanitizePdfText(item.productName), 82) as string[];
    doc.setFont('helvetica', 'bold');
    doc.text(nameLines, 17, y);
    doc.setFont('helvetica', 'normal');
    doc.text(sanitizePdfText(item.variantLabel), 102, y);
    doc.text(String(item.quantity), 142, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatRs(item.lineTotal), pageW - 17, y, { align: 'right' });
    y += Math.max(5.5, nameLines.length * 4.5);

    if (item.cakeMessage) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(74, 31, 36);
      doc.text(`Cake Note: "${sanitizePdfText(item.cakeMessage)}"`, 19, y);
      doc.setTextColor(28, 25, 23);
      doc.setFontSize(9);
      y += 4.5;
    }
    doc.setDrawColor(232, 228, 220);
    doc.line(14, y + 1, pageW - 14, y + 1);
    y += 5;
  }

  y += 3;

  // Totals block
  const totalsX = pageW - 84;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(87, 83, 78);
  doc.text('Subtotal:', totalsX, y);
  doc.text(formatRs(order.subtotal), pageW - 17, y, { align: 'right' });
  y += 5.5;

  if (order.discount > 0) {
    doc.setTextColor(27, 122, 67);
    doc.text(`Discount (${order.promoCodeApplied || 'PROMO'}):`, totalsX, y);
    doc.text(`- ${formatRs(order.discount)}`, pageW - 17, y, { align: 'right' });
    doc.setTextColor(87, 83, 78);
    y += 5.5;
  }

  doc.text('Delivery Fee:', totalsX, y);
  doc.text(order.deliveryFee === 0 ? 'FREE' : formatRs(order.deliveryFee), pageW - 17, y, {
    align: 'right',
  });
  y += 5.5;

  doc.text('Taxes (GST):', totalsX, y);
  doc.text(formatRs(order.tax), pageW - 17, y, { align: 'right' });
  y += 3;

  doc.setDrawColor(74, 31, 36);
  doc.setLineWidth(0.45);
  doc.line(totalsX, y, pageW - 14, y);
  y += 6;

  doc.setTextColor(74, 31, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Total Amount:', totalsX, y);
  doc.text(formatRs(order.total), pageW - 17, y, { align: 'right' });

  y += 14;

  // Payment Box
  doc.setFillColor(250, 249, 246);
  doc.setDrawColor(228, 224, 216);
  doc.roundedRect(14, y - 4, pageW - 28, 24, 2, 2, 'FD');

  doc.setTextColor(74, 31, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Payment Details', 18, y + 2);

  doc.setTextColor(28, 25, 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  const payStatusText =
    order.payment.status === 'verified' ? 'Paid / Verified' : 'Pay on Delivery (COD)';
  doc.text(
    `Method: ${PAYMENT_LABELS[order.payment.method] || order.payment.method}   |   Status: ${payStatusText}`,
    18,
    y + 8.5
  );
  doc.text(`Reference: ${sanitizePdfText(order.payment.reference)}`, 18, y + 14.5);
  doc.text(
    `Detail: ${sanitizePdfText(order.payment.detail)}`,
    pageW - 18,
    y + 14.5,
    { align: 'right' }
  );

  // Footer
  doc.setTextColor(120, 113, 108);
  doc.setFontSize(8);
  doc.text(
    'Thank you for ordering from SWEET CRUMBS BY SADHANA — 100% Pure Veg & Fresh After Order.',
    pageW / 2,
    284,
    { align: 'center' }
  );

  doc.save(`Order-${order.orderId}.pdf`);
}

export function downloadAllOrdersPdf(orders: AdminOrderRecord[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toISOString().slice(0, 10);

  drawHeaderBand(doc, `All Orders Report  •  Generated ${today}`);

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const activeOrders = orders.filter((o) => o.status !== 'delivered').length;
  const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;

  let y = 37;

  // KPI summary bar
  doc.setFillColor(247, 239, 226);
  doc.setDrawColor(216, 190, 148);
  doc.roundedRect(14, y - 3, pageW - 28, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(74, 31, 36);
  doc.text(`Total Orders: ${orders.length}`, 20, y + 6.5);
  doc.text(`Total Value: ${formatRs(totalRevenue)}`, 68, y + 6.5);
  doc.text(`Active: ${activeOrders}`, 128, y + 6.5);
  doc.text(`Delivered: ${deliveredOrders}`, 164, y + 6.5);

  y += 22;

  if (orders.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(87, 83, 78);
    doc.text('No orders recorded yet.', 14, y);
  }

  for (let i = 0; i < orders.length; i += 1) {
    const order = orders[i];
    const addrText = sanitizePdfText(
      [order.address, order.landmark, `${order.city} - ${order.pincode}`].filter(Boolean).join(', ')
    );
    const addrLines = doc.splitTextToSize(`Address: ${addrText}`, pageW - 36) as string[];
    const itemsText = order.items
      .map((it) => `${it.quantity} x ${sanitizePdfText(it.productName)} (${sanitizePdfText(it.variantLabel)})`)
      .join(', ');
    const itemLines = doc.splitTextToSize(`Items: ${itemsText}`, pageW - 36) as string[];

    const cardHeight = 26 + addrLines.length * 4.2 + itemLines.length * 4.2;

    if (y + cardHeight > pageH - 14) {
      doc.addPage();
      y = 18;
    }

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(228, 224, 216);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, y, pageW - 28, cardHeight, 2, 2, 'FD');

    let cy = y + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(74, 31, 36);
    doc.text(`${i + 1}. ${order.orderId}  -  ${getStageLabel(order.status)}`, 18, cy);
    doc.setTextColor(28, 25, 23);
    doc.text(formatRs(order.total), pageW - 18, cy, { align: 'right' });

    cy += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `Customer: ${sanitizePdfText(order.customerName)}  |  Mobile: ${sanitizePdfText(order.phone)}  |  ${sanitizePdfText(formatDateTime(order.createdAt))}`,
      18,
      cy
    );

    cy += 4.8;
    doc.setTextColor(28, 25, 23);
    doc.text(addrLines, 18, cy);
    cy += addrLines.length * 4.2 + 0.8;

    doc.text(itemLines, 18, cy);
    cy += itemLines.length * 4.2 + 1;

    const payStatus = order.payment.status === 'verified' ? 'Paid' : 'COD';
    doc.setTextColor(27, 122, 67);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Payment: ${payStatus} (${PAYMENT_LABELS[order.payment.method] || order.payment.method})  |  Ref: ${sanitizePdfText(order.payment.reference)}  |  ${sanitizePdfText(order.payment.detail)}`,
      18,
      cy
    );

    y += cardHeight + 5;
  }

  doc.save(`SWEET-CRUMBS-All-Orders-${today}.pdf`);
}
