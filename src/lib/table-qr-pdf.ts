import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { Restaurant, RestaurantTable } from './types';

export function buildTableQrUrl(
  originUrl: string,
  slug: string,
  tableNumber: string,
): string {
  const cleanOrigin = originUrl.trim().replace(/\/+$/, '') || 'https://tablepar.app';
  return `${cleanOrigin}/q/${encodeURIComponent(slug)}/${encodeURIComponent(tableNumber)}`;
}

export async function downloadTableQrStandeesPdf(params: {
  restaurant: Restaurant;
  tables: RestaurantTable[];
  originUrl: string;
  filenameSuffix?: string;
}): Promise<void> {
  const { restaurant, tables, originUrl, filenameSuffix } = params;
  const activeTables = tables.filter((t) => t.isActive);
  if (activeTables.length === 0) {
    return;
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const marginX = 12;
  const marginTop = 14;
  const gapX = 6;
  const gapY = 7;
  const cardW = (pageWidth - marginX * 2 - gapX) / 2;
  const cardH = 85;
  const cardsPerPage = 6;

  for (let i = 0; i < activeTables.length; i += 1) {
    if (i > 0 && i % cardsPerPage === 0) {
      doc.addPage();
    }

    const table = activeTables[i];
    const slot = i % cardsPerPage;
    const col = slot % 2;
    const row = Math.floor(slot / 2);
    const x = marginX + col * (cardW + gapX);
    const y = marginTop + row * (cardH + gapY);

    const qrUrl = buildTableQrUrl(originUrl, restaurant.slug, table.tableNumber);
    const qrDataUrl = await QRCode.toDataURL(qrUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: {
        dark: '#2a0309',
        light: '#ffffff',
      },
    });

    // Card background & crimson border
    doc.setFillColor(255, 248, 249);
    doc.setDrawColor(200, 30, 58);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, y, cardW, cardH, 3.5, 3.5, 'FD');

    // Crimson header bar
    doc.setFillColor(200, 30, 58);
    doc.roundedRect(x, y, cardW, 14, 3.5, 3.5, 'F');
    doc.rect(x, y + 8, cardW, 6, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(restaurant.name.slice(0, 26), x + 4, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('TABLEPAR SELF-ORDER & PAY', x + 4, y + 11.2);

    // Cobalt Blue Table Pill
    doc.setFillColor(37, 99, 235);
    doc.roundedRect(x + cardW - 24, y + 3, 20, 8, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(table.tableNumber, x + cardW - 14, y + 8.3, { align: 'center' });

    // QR Code white frame
    const qrSize = 42;
    const qrX = x + (cardW - qrSize) / 2;
    const qrY = y + 18;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.4);
    doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 2.5, 2.5, 'FD');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    // Caption & instructions
    doc.setTextColor(42, 3, 9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`SCAN FOR ${table.tableNumber} MENU`, x + cardW / 2, y + 68, {
      align: 'center',
    });

    doc.setTextColor(37, 99, 235);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(
      `Order Food  •  Track Kitchen  •  Pay UPI (${table.capacity} Seats)`,
      x + cardW / 2,
      y + 73,
      { align: 'center' },
    );

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    const shortUrl = qrUrl.replace(/^https?:\/\//, '');
    doc.text(shortUrl.slice(0, 44), x + cardW / 2, y + 79, {
      align: 'center',
    });
  }

  const safeSlug = restaurant.slug.replace(/[^a-z0-9-_]/gi, '-');
  const suffix = filenameSuffix ? `-${filenameSuffix}` : '-all-tables';
  doc.save(`${safeSlug}-qr-standees${suffix}.pdf`);
}
