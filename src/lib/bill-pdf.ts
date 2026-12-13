'use client';

import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { ReceiptPaperWidth } from '@/components/invoices/PrintableInvoice';
import {
  amountToWords,
  buildBillQrData,
  computeInvoiceTaxBreakdown,
  formatPdfCurrency,
} from '@/lib/bill-helpers';
import { round2 } from '@/lib/calculations';
import type {
  Invoice,
  Payment,
  Restaurant,
  RestaurantSetting,
} from '@/lib/types';

async function loadLogoDataUrl(url?: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) {
    return url;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadInvoicePdf(params: {
  invoice: Invoice;
  restaurant: Restaurant;
  settings: RestaurantSetting | null;
  payments: Payment[];
  paperWidth?: ReceiptPaperWidth;
}): Promise<void> {
  const {
    invoice,
    restaurant,
    settings,
    payments,
    paperWidth = 'a4',
  } = params;
  const currency = settings?.currency ?? 'INR';
  const balance = round2(Math.max(0, invoice.grandTotal - invoice.paidAmount));
  const taxBreakdown = computeInvoiceTaxBreakdown(invoice, settings);
  const qrData = buildBillQrData({ invoice, restaurant, settings });
  const qrDataUrl = await QRCode.toDataURL(qrData.payload, {
    width: 320,
    margin: 1,
    color: { dark: '#06281e', light: '#ffffff' },
  });
  const logoData = await loadLogoDataUrl(restaurant.logoUrl);

  const isThermal = paperWidth === '58mm' || paperWidth === '80mm';
  const pageWidthMm =
    paperWidth === '58mm' ? 58 : paperWidth === '80mm' ? 80 : 210;
  const margin = isThermal ? 4 : 14;
  const contentWidth = pageWidthMm - margin * 2;

  // Estimate page height accurately for thermal paper rolls
  const estimatedThermalHeight =
    155 +
    invoice.lineItemsSnapshot.length * (isThermal ? 9 : 8) +
    taxBreakdown.taxRows.length * 6 +
    payments.length * 6;
  const pageHeightMm = isThermal ? Math.max(190, estimatedThermalHeight) : 297;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: isThermal ? [pageWidthMm, pageHeightMm] : 'a4',
  });

  let y = isThermal ? 6 : 14;
  const center = pageWidthMm / 2;
  const rightX = pageWidthMm - margin;

  const ensureSpace = (neededMm: number) => {
    if (!isThermal && y + neededMm > 282) {
      doc.addPage();
      y = 14;
    }
  };

  const drawDashedLine = () => {
    doc.setDrawColor(180, 196, 188);
    doc.setLineWidth(0.25);
    doc.line(margin, y, rightX, y);
    y += 3.5;
  };

  // Header brand strip (A4) or centered header (thermal)
  if (!isThermal) {
    doc.setFillColor(255, 241, 242);
    doc.roundedRect(margin, y - 3, contentWidth, 34, 3, 3, 'F');
    doc.setDrawColor(200, 30, 58);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y - 3, contentWidth, 34, 3, 3, 'S');
  }

  let textStartX = margin;
  if (logoData && !isThermal) {
    try {
      const fmt = logoData.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(logoData, fmt, margin + 3, y + 1, 20, 20);
      textStartX = margin + 27;
    } catch {
      textStartX = margin + 3;
    }
  } else if (logoData && isThermal) {
    try {
      const fmt = logoData.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(logoData, fmt, center - 7, y, 14, 14);
      y += 16;
    } catch {
      // Ignore invalid logo format
    }
  }

  doc.setTextColor(42, 3, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isThermal ? 10.5 : 15);
  if (isThermal) {
    doc.text(restaurant.name, center, y, { align: 'center', maxWidth: contentWidth });
    y += 4.5;
  } else {
    doc.text(restaurant.name, textStartX + 3, y + 4);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isThermal ? 6.8 : 8.5);
  doc.setTextColor(71, 85, 105);

  if (isThermal) {
    if (restaurant.address) {
      const lines = doc.splitTextToSize(restaurant.address, contentWidth);
      doc.text(lines, center, y, { align: 'center' });
      y += lines.length * 3.1;
    }
    if (restaurant.phone) {
      doc.text(`Ph: ${restaurant.phone}`, center, y, { align: 'center' });
      y += 3.2;
    }
    if (restaurant.gstin) {
      doc.text(`GSTIN: ${restaurant.gstin}`, center, y, { align: 'center' });
      y += 3.2;
    }
    if (restaurant.fssaiNo) {
      doc.text(`FSSAI: ${restaurant.fssaiNo}`, center, y, { align: 'center' });
      y += 3.2;
    }
  } else {
    let subY = y + 9.5;
    if (restaurant.address) {
      doc.text(restaurant.address, textStartX + 3, subY, { maxWidth: 112 });
      subY += 4.2;
    }
    const contactParts = [
      restaurant.phone ? `Ph: ${restaurant.phone}` : '',
      restaurant.email ? restaurant.email : '',
    ].filter(Boolean);
    if (contactParts.length > 0) {
      doc.text(contactParts.join('  |  '), textStartX + 3, subY);
      subY += 4.2;
    }
    const taxParts = [
      restaurant.gstin ? `GSTIN: ${restaurant.gstin}` : '',
      restaurant.fssaiNo ? `FSSAI Lic: ${restaurant.fssaiNo}` : '',
    ].filter(Boolean);
    if (taxParts.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text(taxParts.join('  |  '), textStartX + 3, subY);
    }

    // Document badge on right
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(200, 30, 58);
    doc.text(
      invoice.status === 'VOID' ? 'VOIDED INVOICE' : 'TAX INVOICE',
      rightX - 4,
      y + 6,
      { align: 'right' },
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`#${invoice.invoiceNumber}`, rightX - 4, y + 12, {
      align: 'right',
    });
    doc.text(`Status: ${invoice.status}`, rightX - 4, y + 17, {
      align: 'right',
    });
    y += 36;
  }

  if (isThermal) {
    y += 1;
    drawDashedLine();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(5, 150, 105);
    doc.text(
      invoice.status === 'VOID' ? 'VOIDED TAX INVOICE' : 'TAX INVOICE',
      center,
      y,
      { align: 'center' },
    );
    y += 4;
  }

  // Metadata Block
  doc.setFontSize(isThermal ? 7 : 9);
  doc.setTextColor(15, 23, 42);
  const metaRows: [string, string][] = [
    ['Invoice No', `${invoice.invoiceNumber}${invoice.reprintCount > 0 ? ` (Reprint #${invoice.reprintCount})` : ''}`],
    ['Date & Time', new Date(invoice.issuedAt).toLocaleString()],
    ['Table / Order', `${invoice.tableNumber} • ${invoice.orderId.slice(0, 12)}`],
    ['Status', invoice.status],
    ...(invoice.cashierName ? [['Cashier / Staff', invoice.cashierName] as [string, string]] : []),
    ...(invoice.customerName || invoice.customerPhone
      ? [
          [
            'Customer',
            `${invoice.customerName ?? 'Guest'}${invoice.customerPhone ? ` (${invoice.customerPhone})` : ''}`,
          ] as [string, string],
        ]
      : []),
  ];

  if (isThermal) {
    for (const [label, val] of metaRows) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`${label}:`, margin, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(val, rightX, y, { align: 'right', maxWidth: contentWidth * 0.65 });
      y += 3.6;
    }
  } else {
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'S');
    let my = y + 5.5;
    for (let i = 0; i < metaRows.length; i++) {
      const [label, val] = metaRows[i];
      const isRightCol = i % 2 === 1;
      const x = isRightCol ? margin + contentWidth / 2 + 4 : margin + 4;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(`${label}:`, x, my);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(val, x + 28, my, { maxWidth: contentWidth / 2 - 34 });
      if (isRightCol || i === metaRows.length - 1) my += 6;
    }
    y += 28;
  }

  if (invoice.status === 'VOID') {
    doc.setFillColor(254, 226, 226);
    doc.rect(margin, y, contentWidth, isThermal ? 6 : 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 7 : 8.5);
    doc.setTextColor(185, 28, 28);
    doc.text(
      `VOIDED: ${invoice.voidReason ?? 'Cancelled bill'}`,
      center,
      y + (isThermal ? 4 : 5.3),
      { align: 'center', maxWidth: contentWidth - 4 },
    );
    y += isThermal ? 8 : 11;
  }

  drawDashedLine();

  // Line Items Table Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isThermal ? 6.8 : 8.5);
  doc.setTextColor(71, 85, 105);
  if (isThermal) {
    doc.text('ITEM', margin, y);
    doc.text('QTY', rightX - 24, y, { align: 'right' });
    doc.text('RATE', rightX - 13, y, { align: 'right' });
    doc.text('AMT', rightX, y, { align: 'right' });
    y += 3.5;
  } else {
    doc.setFillColor(240, 253, 244);
    doc.rect(margin, y - 3.5, contentWidth, 7, 'F');
    doc.text('#', margin + 2, y);
    doc.text('ITEM DESCRIPTION', margin + 10, y);
    doc.text('QTY', rightX - 58, y, { align: 'right' });
    doc.text('RATE', rightX - 38, y, { align: 'right' });
    doc.text('GST%', rightX - 20, y, { align: 'right' });
    doc.text('AMOUNT', rightX - 2, y, { align: 'right' });
    y += 6;
  }

  // Items Rows
  doc.setFontSize(isThermal ? 6.8 : 9);
  invoice.lineItemsSnapshot.forEach((item, idx) => {
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);

    if (isThermal) {
      const nameLines = doc.splitTextToSize(item.productName, contentWidth * 0.48);
      doc.text(nameLines, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.text(String(item.quantity), rightX - 24, y, { align: 'right' });
      doc.text(item.unitPrice.toFixed(2), rightX - 13, y, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(item.lineTotal.toFixed(2), rightX, y, { align: 'right' });
      y += Math.max(nameLines.length * 3.2, 3.6);
      if (item.notes) {
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text(`Note: ${item.notes}`, margin + 2, y, { maxWidth: contentWidth - 4 });
        doc.setFontSize(6.8);
        y += 3;
      }
    } else {
      const nameLines = doc.splitTextToSize(item.productName, contentWidth - 80);
      doc.setFont('helvetica', 'normal');
      doc.text(String(idx + 1), margin + 2, y);
      doc.setFont('helvetica', 'bold');
      doc.text(nameLines, margin + 10, y);
      doc.setFont('helvetica', 'normal');
      doc.text(String(item.quantity), rightX - 58, y, { align: 'right' });
      doc.text(formatPdfCurrency(item.unitPrice, currency), rightX - 38, y, {
        align: 'right',
      });
      doc.text(`${item.taxRate}%`, rightX - 20, y, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(formatPdfCurrency(item.lineTotal, currency), rightX - 2, y, {
        align: 'right',
      });
      y += Math.max(nameLines.length * 4.5, 5.5);
      if (item.notes) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`Note: ${item.notes}`, margin + 10, y);
        doc.setFontSize(9);
        y += 4;
      }
    }
  });

  y += 1.5;
  drawDashedLine();

  // Item Count + Totals Summary
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isThermal ? 6.8 : 8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Items: ${taxBreakdown.itemCount}  |  Total Units: ${taxBreakdown.totalQty}  |  Tax Mode: ${settings?.taxMode ?? 'EXCLUSIVE'}`,
    margin,
    y,
  );
  y += isThermal ? 4 : 5.5;

  const summaryRow = (label: string, value: string, bold = false, accent = false) => {
    ensureSpace(8);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? (isThermal ? 8.5 : 11) : isThermal ? 7 : 9);
    if (accent) {
      doc.setTextColor(5, 150, 105);
    } else if (bold) {
      doc.setTextColor(42, 3, 9);
    } else {
      doc.setTextColor(51, 65, 85);
    }
    doc.text(label, margin, y);
    doc.text(value, rightX, y, { align: 'right' });
    y += bold ? (isThermal ? 4.8 : 6.2) : isThermal ? 3.8 : 4.8;
  };

  summaryRow('Subtotal', formatPdfCurrency(invoice.subtotal, currency));
  if (invoice.discountAmount > 0) {
    summaryRow(
      'Discount',
      `-${formatPdfCurrency(invoice.discountAmount, currency)}`,
      false,
      true,
    );
  }
  const halfTax = round2(invoice.taxAmount / 2);
  summaryRow('CGST', formatPdfCurrency(halfTax, currency));
  summaryRow('SGST', formatPdfCurrency(round2(invoice.taxAmount - halfTax), currency));
  if (invoice.roundOffAmount !== 0) {
    summaryRow('Round Off', formatPdfCurrency(invoice.roundOffAmount, currency));
  }

  y += 1;
  drawDashedLine();
  summaryRow('GRAND TOTAL', formatPdfCurrency(invoice.grandTotal, currency), true);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(isThermal ? 6.2 : 8);
  doc.setTextColor(71, 85, 105);
  const wordsLines = doc.splitTextToSize(
    `In Words: ${amountToWords(invoice.grandTotal, currency)}`,
    contentWidth,
  );
  doc.text(wordsLines, margin, y);
  y += wordsLines.length * (isThermal ? 3.1 : 4) + 1.5;

  summaryRow('Paid Amount', formatPdfCurrency(invoice.paidAmount, currency), false, true);
  if (balance > 0 && invoice.status !== 'VOID') {
    summaryRow('Balance Due', formatPdfCurrency(balance, currency), true);
  }

  // GST Tax Slab Breakdown Table (when non-zero tax slabs exist)
  if (taxBreakdown.taxRows.length > 0) {
    ensureSpace(22);
    y += 2;
    drawDashedLine();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 6.5 : 8);
    doc.setTextColor(42, 3, 9);
    doc.text('GST Tax Slab Breakdown', margin, y);
    y += isThermal ? 3.5 : 4.5;

    doc.setFontSize(isThermal ? 6 : 7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('SLAB', margin, y);
    doc.text('TAXABLE', rightX - (isThermal ? 30 : 62), y, { align: 'right' });
    doc.text('CGST', rightX - (isThermal ? 15 : 32), y, { align: 'right' });
    doc.text('SGST', rightX, y, { align: 'right' });
    y += isThermal ? 3.2 : 4.2;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    for (const row of taxBreakdown.taxRows) {
      doc.text(`${row.taxRate}%`, margin, y);
      doc.text(row.taxableValue.toFixed(2), rightX - (isThermal ? 30 : 62), y, {
        align: 'right',
      });
      doc.text(
        `${row.cgstAmount.toFixed(2)} (${row.cgstRate}%)`,
        rightX - (isThermal ? 15 : 32),
        y,
        { align: 'right' },
      );
      doc.text(
        `${row.sgstAmount.toFixed(2)} (${row.sgstRate}%)`,
        rightX,
        y,
        { align: 'right' },
      );
      y += isThermal ? 3.2 : 4.2;
    }
  }

  // Payments Ledger
  if (payments.length > 0) {
    ensureSpace(18);
    y += 1.5;
    drawDashedLine();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 6.8 : 8.5);
    doc.setTextColor(42, 3, 9);
    doc.text('Payments Recorded', margin, y);
    y += isThermal ? 3.5 : 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 6.4 : 8);
    doc.setTextColor(51, 65, 85);
    for (const p of payments) {
      const label = `${p.method}${p.reference ? ` (${p.reference})` : ''} • ${new Date(p.paidAt).toLocaleDateString()}`;
      doc.text(label, margin, y, { maxWidth: contentWidth * 0.65 });
      doc.setFont('helvetica', 'bold');
      doc.text(formatPdfCurrency(p.amount, currency), rightX, y, {
        align: 'right',
      });
      doc.setFont('helvetica', 'normal');
      y += isThermal ? 3.5 : 4.5;
    }
  }

  // QR Code Section
  const qrBoxSize = isThermal ? 24 : 30;
  ensureSpace(qrBoxSize + 18);
  y += 2;
  drawDashedLine();

  if (isThermal) {
    doc.addImage(
      qrDataUrl,
      'PNG',
      center - qrBoxSize / 2,
      y,
      qrBoxSize,
      qrBoxSize,
    );
    y += qrBoxSize + 3.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(5, 150, 105);
    doc.text(qrData.title, center, y, { align: 'center' });
    y += 3.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    doc.text(qrData.subtitle, center, y, {
      align: 'center',
      maxWidth: contentWidth,
    });
    y += 4.5;
  } else {
    doc.setFillColor(240, 253, 244);
    doc.roundedRect(margin, y, contentWidth, qrBoxSize + 6, 2.5, 2.5, 'F');
    doc.addImage(qrDataUrl, 'PNG', margin + 4, y + 3, qrBoxSize, qrBoxSize);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(5, 150, 105);
    doc.text(qrData.title, margin + qrBoxSize + 10, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(qrData.subtitle, margin + qrBoxSize + 10, y + 16);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      qrData.mode === 'UPI_PAY'
        ? 'Scan using GPay, PhonePe, Paytm, or any UPI app to complete payment.'
        : 'Scan to inspect verified digital tax invoice summary.',
      margin + qrBoxSize + 10,
      y + 22,
      { maxWidth: contentWidth - qrBoxSize - 14 },
    );
    y += qrBoxSize + 10;
  }

  // Footer Note
  ensureSpace(12);
  drawDashedLine();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isThermal ? 6.8 : 8.5);
  doc.setTextColor(42, 3, 9);
  const footerNote =
    restaurant.invoiceFooterNote || `Thank you for dining with ${restaurant.name}!`;
  const footerLines = doc.splitTextToSize(footerNote, contentWidth);
  doc.text(footerLines, center, y, { align: 'center' });
  y += footerLines.length * (isThermal ? 3.2 : 4.2) + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isThermal ? 5.8 : 7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Powered by Tablepar POS • Authorized Computerized Tax Invoice', center, y, {
    align: 'center',
  });

  doc.save(`${invoice.invoiceNumber}-${paperWidth}.pdf`);
}
