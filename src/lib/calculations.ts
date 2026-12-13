import type { Invoice, OrderItem, Payment, TaxClassification, TaxMode } from './types';

export function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `₹${safe.toFixed(2)}`;
  }
}

export function formatElapsedMinutes(isoDate: string, nowMs = Date.now()): string {
  const diffMs = Math.max(0, nowMs - new Date(isoDate).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 1) return 'Just now';
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${mins}m`;
}

export function formatLiveOccupiedDuration(
  isoDate: string,
  nowMs = Date.now(),
): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function getElapsedMinutesCount(
  isoDate: string,
  nowMs = Date.now(),
): number {
  return Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 60000));
}

export function taxRateFromClassification(
  taxType: TaxClassification,
  customRate = 0,
): number {
  switch (taxType) {
    case 'GST_5':
      return 5;
    case 'GST_12':
      return 12;
    case 'GST_18':
      return 18;
    case 'EXEMPT':
      return 0;
    case 'CUSTOM':
      return Math.max(0, customRate);
  }
}

export interface CalculatedTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  roundOffAmount: number;
  grandTotal: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateOrderTotals(params: {
  items: Pick<OrderItem, 'unitPriceSnapshot' | 'taxRateSnapshot' | 'quantity'>[];
  discountAmount: number;
  taxMode: TaxMode;
  enableRounding: boolean;
}): CalculatedTotals {
  const { items, discountAmount, taxMode, enableRounding } = params;

  const rawSubtotal = round2(
    items.reduce(
      (sum, item) => sum + item.unitPriceSnapshot * item.quantity,
      0,
    ),
  );

  const clampedDiscount = round2(
    Math.min(Math.max(0, discountAmount), rawSubtotal),
  );

  const discountRatio =
    rawSubtotal > 0 ? (rawSubtotal - clampedDiscount) / rawSubtotal : 1;

  let totalTax = 0;
  let netBase = 0;

  for (const item of items) {
    const lineGross = item.unitPriceSnapshot * item.quantity * discountRatio;
    const rate = Math.max(0, item.taxRateSnapshot) / 100;

    if (taxMode === 'INCLUSIVE') {
      const base = rate > 0 ? lineGross / (1 + rate) : lineGross;
      const tax = lineGross - base;
      netBase += base;
      totalTax += tax;
    } else {
      netBase += lineGross;
      totalTax += lineGross * rate;
    }
  }

  const taxAmount = round2(totalTax);
  const preRoundTotal =
    taxMode === 'INCLUSIVE'
      ? round2(rawSubtotal - clampedDiscount)
      : round2(rawSubtotal - clampedDiscount + taxAmount);

  const grandTotal = enableRounding
    ? Math.round(preRoundTotal)
    : preRoundTotal;
  const roundOffAmount = round2(grandTotal - preRoundTotal);

  return {
    subtotal: taxMode === 'INCLUSIVE' ? round2(netBase + clampedDiscount) : rawSubtotal,
    discountAmount: clampedDiscount,
    taxAmount,
    roundOffAmount,
    grandTotal,
  };
}

export function isSameLocalDay(isoA: string, isoB: string): boolean {
  const a = new Date(isoA);
  const b = new Date(isoB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isWithinDateRange(
  iso: string,
  fromYmd: string,
  toYmd: string,
): boolean {
  if (!fromYmd && !toYmd) return true;
  const d = new Date(iso);
  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (fromYmd && ymd < fromYmd) return false;
  if (toYmd && ymd > toYmd) return false;
  return true;
}

export function formatYmd(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface TopSellingItem {
  productName: string;
  quantity: number;
  revenue: number;
}

export function computeTopSellingItems(
  invoices: Invoice[],
): TopSellingItem[] {
  const map = new Map<string, TopSellingItem>();
  for (const inv of invoices) {
    if (inv.status === 'VOID') continue;
    for (const item of inv.lineItemsSnapshot) {
      const existing = map.get(item.productName) ?? {
        productName: item.productName,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue = round2(existing.revenue + item.lineTotal);
      map.set(item.productName, existing);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
}

export function computePaymentMethodTotals(
  invoices: Invoice[],
  payments: Payment[],
) {
  const validIds = new Set(
    invoices.filter((i) => i.status !== 'VOID').map((i) => i.id),
  );
  const totals = { CASH: 0, UPI: 0, CARD: 0, OTHER: 0 };
  for (const p of payments) {
    if (!validIds.has(p.invoiceId)) continue;
    totals[p.method] = round2(totals[p.method] + p.amount);
  }
  return totals;
}
