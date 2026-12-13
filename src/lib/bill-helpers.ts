import { round2 } from '@/lib/calculations';
import type {
  Invoice,
  Restaurant,
  RestaurantSetting,
} from '@/lib/types';

export interface TaxSlabRow {
  taxRate: number;
  taxableValue: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  totalTax: number;
}

export interface InvoiceTaxBreakdown {
  totalQty: number;
  itemCount: number;
  taxRows: TaxSlabRow[];
}

/**
 * Computes total unit count and per-GST-slab CGST/SGST breakdown from invoice items.
 */
export function computeInvoiceTaxBreakdown(
  invoice: Invoice,
  settings: RestaurantSetting | null,
): InvoiceTaxBreakdown {
  const taxMode = settings?.taxMode ?? 'EXCLUSIVE';
  const rawSubtotal = invoice.lineItemsSnapshot.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const discountRatio =
    rawSubtotal > 0
      ? Math.max(0, rawSubtotal - invoice.discountAmount) / rawSubtotal
      : 1;

  const grouped = new Map<
    number,
    { taxableValue: number; totalTax: number }
  >();
  let totalQty = 0;

  for (const item of invoice.lineItemsSnapshot) {
    totalQty += item.quantity;
    const rate = Math.max(0, item.taxRate);
    const grossAfterDiscount =
      item.unitPrice * item.quantity * discountRatio;

    let taxable = grossAfterDiscount;
    let tax = 0;
    if (rate > 0) {
      if (taxMode === 'INCLUSIVE') {
        taxable = grossAfterDiscount / (1 + rate / 100);
        tax = grossAfterDiscount - taxable;
      } else {
        tax = grossAfterDiscount * (rate / 100);
      }
    }

    const prev = grouped.get(rate) ?? { taxableValue: 0, totalTax: 0 };
    grouped.set(rate, {
      taxableValue: prev.taxableValue + taxable,
      totalTax: prev.totalTax + tax,
    });
  }

  const taxRows: TaxSlabRow[] = Array.from(grouped.entries())
    .sort(([a], [b]) => a - b)
    .map(([taxRate, vals]) => {
      const totalTax = round2(vals.totalTax);
      const cgstAmount = round2(totalTax / 2);
      const sgstAmount = round2(totalTax - cgstAmount);
      return {
        taxRate,
        taxableValue: round2(vals.taxableValue),
        cgstRate: round2(taxRate / 2),
        cgstAmount,
        sgstRate: round2(taxRate / 2),
        sgstAmount,
        totalTax,
      };
    });

  return {
    totalQty,
    itemCount: invoice.lineItemsSnapshot.length,
    taxRows,
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return `${TENS[ten]}${one > 0 ? ` ${ONES[one]}` : ''}`;
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(' ');
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const crore = Math.floor(num / 10_000_000);
  const lakh = Math.floor((num % 10_000_000) / 100_000);
  const thousand = Math.floor((num % 100_000) / 1_000);
  const rest = num % 1_000;
  const parts: string[] = [];
  if (crore > 0) parts.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));
  return parts.join(' ').trim();
}

/**
 * Formats an invoice grand total into words (Indian numbering for INR).
 */
export function amountToWords(amount: number, currency = 'INR'): string {
  const safe = Math.max(0, round2(Number.isFinite(amount) ? amount : 0));
  const whole = Math.floor(safe);
  const fraction = Math.round((safe - whole) * 100);
  const majorLabel = currency === 'USD' ? 'Dollars' : 'Rupees';
  const minorLabel = currency === 'USD' ? 'Cents' : 'Paise';

  const majorWords = integerToIndianWords(whole);
  if (fraction > 0) {
    return `${majorLabel} ${majorWords} and ${twoDigitsToWords(fraction)} ${minorLabel} Only`;
  }
  return `${majorLabel} ${majorWords} Only`;
}

export interface BillQrData {
  mode: 'UPI_PAY' | 'BILL_VERIFY';
  title: string;
  subtitle: string;
  payload: string;
}

/**
 * Builds UPI Payment QR payload when UPI ID exists and balance > 0,
 * or a verified E-Bill summary QR otherwise.
 */
export function buildBillQrData(params: {
  invoice: Invoice;
  restaurant: Restaurant;
  settings: RestaurantSetting | null;
}): BillQrData {
  const { invoice, restaurant, settings } = params;
  const currency = settings?.currency ?? 'INR';
  const balance = round2(Math.max(0, invoice.grandTotal - invoice.paidAmount));
  const upiId = restaurant.upiId?.trim();

  if (upiId && balance > 0 && invoice.status !== 'VOID') {
    const payUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(restaurant.name)}&tr=${encodeURIComponent(invoice.invoiceNumber)}&tn=${encodeURIComponent(`Bill ${invoice.invoiceNumber} Table ${invoice.tableNumber}`)}&am=${balance.toFixed(2)}&cu=${encodeURIComponent(currency)}`;
    return {
      mode: 'UPI_PAY',
      title: 'Scan to Pay via UPI',
      subtitle: `${upiId} • Due ${formatPdfCurrency(balance, currency)}`,
      payload: payUrl,
    };
  }

  const verifyPayload = [
    `TABLEPAR TAX INVOICE`,
    `REST:${restaurant.name}`,
    restaurant.gstin ? `GSTIN:${restaurant.gstin}` : '',
    `INV:${invoice.invoiceNumber}`,
    `TBL:${invoice.tableNumber}`,
    `DATE:${invoice.issuedAt}`,
    `SUB:${invoice.subtotal.toFixed(2)}`,
    `TAX:${invoice.taxAmount.toFixed(2)}`,
    `TOTAL:${invoice.grandTotal.toFixed(2)} ${currency}`,
    `PAID:${invoice.paidAmount.toFixed(2)}`,
    `STATUS:${invoice.status}`,
  ]
    .filter(Boolean)
    .join(' | ');

  return {
    mode: 'BILL_VERIFY',
    title:
      invoice.status === 'VOID'
        ? 'Voided Bill Record'
        : 'Digital E-Bill Verification',
    subtitle: `${invoice.invoiceNumber} • ${invoice.status}`,
    payload: verifyPayload,
  };
}

/**
 * ASCII-safe currency formatting for standard PDF fonts (Helvetica lacks ₹ glyph).
 */
export function formatPdfCurrency(amount: number, currency = 'INR'): string {
  const safe = round2(Number.isFinite(amount) ? amount : 0);
  const formatted = safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'USD' ? `$${formatted}` : `Rs. ${formatted}`;
}
