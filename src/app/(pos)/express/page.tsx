'use client';

import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  Minus,
  Package,
  Plus,
  QrCode,
  Receipt,
  Search,
  Sparkles,
  Store,
  Trash2,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BillQrSvg } from '@/components/invoices/BillQrSvg';
import { Badge } from '@/components/ui/Badge';
import { downloadInvoicePdf } from '@/lib/bill-pdf';
import { calculateOrderTotals, formatCurrency } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';
import type { PaymentMethod } from '@/lib/types';

export default function ExpressBillingPage() {
  const {
    activeRestaurant,
    activeSettings,
    tenantCategories,
    tenantProducts,
    tenantOrders,
    tenantInvoices,
    tenantPayments,
    checkoutExpressOrder,
  } = usePosStore();

  const [orderType, setOrderType] = useState<'COUNTER' | 'PARCEL'>('COUNTER');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [discountInput, setDiscountInput] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showUpiQr, setShowUpiQr] = useState(false);
  const [lastCompleted, setLastCompleted] = useState<{
    invoiceId: string;
    tokenNumber: string;
    method: PaymentMethod;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const currency = activeSettings?.currency ?? 'INR';

  const activeCategories = useMemo(
    () =>
      tenantCategories
        .filter((c) => c.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [tenantCategories],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenantProducts
      .filter((p) => p.isActive && p.isAvailable)
      .filter((p) => {
        if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) {
          return false;
        }
        if (q && !p.name.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [searchQuery, selectedCategoryId, tenantProducts]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => {
        const product = tenantProducts.find((p) => p.id === productId);
        return product ? { product, quantity } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cart, tenantProducts]);

  const totalUnits = cartEntries.reduce((sum, x) => sum + x.quantity, 0);
  const parsedDiscount = Math.max(0, Number.parseFloat(discountInput) || 0);

  const totals = useMemo(() => {
    return calculateOrderTotals({
      items: cartEntries.map((x) => ({
        unitPriceSnapshot: x.product.price,
        taxRateSnapshot: x.product.taxRate,
        quantity: x.quantity,
      })),
      discountAmount: parsedDiscount,
      taxMode: activeSettings?.taxMode ?? 'EXCLUSIVE',
      enableRounding: activeSettings?.enableRounding ?? true,
    });
  }, [
    activeSettings?.enableRounding,
    activeSettings?.taxMode,
    cartEntries,
    parsedDiscount,
  ]);

  const expressInvoices = useMemo(
    () =>
      tenantInvoices
        .filter((inv) => Boolean(inv.tokenNumber) && inv.status !== 'VOID')
        .slice(0, 12),
    [tenantInvoices],
  );

  const expressRevenue = useMemo(
    () => expressInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0),
    [expressInvoices],
  );

  const lastInvoice = useMemo(
    () =>
      lastCompleted
        ? tenantInvoices.find((i) => i.id === lastCompleted.invoiceId) ?? null
        : null,
    [lastCompleted, tenantInvoices],
  );

  const expressOrdersTodayCount = useMemo(
    () => tenantOrders.filter((o) => o.source === 'EXPRESS').length,
    [tenantOrders],
  );

  function bumpQty(productId: string, delta: number) {
    setCart((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  }

  function handleCheckout(method: PaymentMethod) {
    if (cartEntries.length === 0) return;
    setErrorMessage(null);
    const res = checkoutExpressOrder({
      items: cartEntries.map((x) => ({
        productId: x.product.id,
        quantity: x.quantity,
      })),
      method,
      orderType,
      discountAmount: parsedDiscount > 0 ? parsedDiscount : undefined,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      reference: method === 'UPI' ? 'EXPRESS-UPI' : `EXPRESS-${method}`,
    });

    if (!res.ok || !res.id) {
      setErrorMessage(res.error ?? 'Could not complete Express checkout.');
      return;
    }

    setLastCompleted({
      invoiceId: res.id,
      tokenNumber: res.tokenNumber ?? 'TOK',
      method,
    });
    setCart({});
    setDiscountInput('');
    setCustomerName('');
    setCustomerPhone('');
    setShowUpiQr(false);
  }

  async function handlePrintInvoicePdf(
    invoiceId: string,
    paperWidth: '58mm' | '80mm' | 'a4',
  ) {
    if (!activeRestaurant) return;
    const inv = tenantInvoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    setDownloadingPdf(true);
    try {
      await downloadInvoicePdf({
        invoice: inv,
        restaurant: activeRestaurant,
        settings: activeSettings,
        payments: tenantPayments.filter((p) => p.invoiceId === inv.id),
        paperWidth,
      });
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (!activeRestaurant) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center text-sm text-rose-800/75">
        Select an active food shop / outlet to use Fast-Food Express Billing.
      </div>
    );
  }

  const nextTokenPreview = `TOK-${String(
    activeSettings?.nextExpressToken ?? expressOrdersTodayCount + 1,
  ).padStart(3, '0')}`;

  const quickUpiPayload = activeRestaurant.upiId
    ? `upi://pay?pa=${encodeURIComponent(activeRestaurant.upiId)}&pn=${encodeURIComponent(activeRestaurant.name)}&tn=${encodeURIComponent(`Express ${nextTokenPreview}`)}&am=${totals.grandTotal.toFixed(2)}&cu=${encodeURIComponent(currency)}`
    : `EXPRESS BILL | ${activeRestaurant.name} | ${nextTokenPreview} | TOTAL ${totals.grandTotal.toFixed(2)} ${currency}`;

  return (
    <section className="space-y-5">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/80 bg-blue-50/85 px-3 py-1 text-[11px] font-bold text-blue-700">
              <Zap className="h-3.5 w-3.5" />
              Tablepar Edition 3 • Fast-Food Express 2-Tap Billing
            </div>
            <h1 className="text-2xl font-bold text-rose-950">
              Quick Counter &amp; Token POS
            </h1>
            <p className="text-xs text-rose-900/75">
              Zero table management — tap items, choose Counter or Parcel,
              collect Cash/UPI/Card &amp; print 58mm token slip in 2 seconds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-rose-200/80 bg-white/85 px-3 py-2 text-right">
              <p className="text-[10px] font-semibold uppercase text-rose-700">
                Express Today ({expressInvoices.length})
              </p>
              <p className="text-sm font-extrabold text-rose-950">
                {formatCurrency(expressRevenue, currency)}
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-blue-200/80 bg-white/90 p-1">
              <button
                type="button"
                onClick={() => setOrderType('COUNTER')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  orderType === 'COUNTER'
                    ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                    : 'text-rose-900 hover:bg-rose-50'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                Counter
              </button>
              <button
                type="button"
                onClick={() => setOrderType('PARCEL')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  orderType === 'PARCEL'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                    : 'text-blue-800 hover:bg-blue-50'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Parcel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Big Fast-Tap Tiles */}
        <div className="space-y-4 lg:col-span-7">
          <div className="glass-card rounded-2xl p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-rose-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick search burger, vada pav, chai, combo..."
                className="w-full rounded-xl border border-rose-200/80 bg-white/90 py-2.5 pr-3 pl-9 text-sm text-rose-950 placeholder:text-rose-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategoryId === 'ALL'
                    ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                    : 'border border-rose-200/80 bg-white/85 text-rose-900 hover:bg-rose-50'
                }`}
              >
                All Items
              </button>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selectedCategoryId === cat.id
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                      : 'border border-rose-200/80 bg-white/85 text-rose-900 hover:bg-rose-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredProducts.map((product) => {
              const qty = cart[product.id] ?? 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => bumpQty(product.id, 1)}
                  className={`glass-card group relative flex flex-col justify-between rounded-2xl p-3.5 text-left transition active:scale-[0.98] ${
                    qty > 0
                      ? 'border-blue-500 ring-2 ring-blue-500/20'
                      : 'hover:border-rose-400'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-md bg-rose-100/90 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                        GST {product.taxRate}%
                      </span>
                      {qty > 0 && (
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-1.5 text-xs font-extrabold text-white shadow-xs">
                          {qty}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-bold text-rose-950">
                      {product.name}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2">
                    <span className="text-sm font-extrabold text-rose-700">
                      {formatCurrency(product.price, currency)}
                    </span>
                    <span className="rounded-lg bg-rose-100/80 px-2 py-0.5 text-[10px] font-bold text-rose-800 group-hover:bg-rose-600 group-hover:text-white">
                      +1 Tap
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Quick Cart + 1-Tap Pay + Recent Tokens */}
        <div className="space-y-4 lg:col-span-5">
          {lastInvoice && lastCompleted && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/95 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-extrabold text-emerald-950">
                      Token {lastCompleted.tokenNumber} Settled (
                      {lastCompleted.method})
                    </p>
                    <p className="text-xs text-emerald-800">
                      {lastInvoice.invoiceNumber} •{' '}
                      {formatCurrency(lastInvoice.grandTotal, currency)}
                    </p>
                  </div>
                </div>
                <Badge tone="emerald">PAID</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handlePrintInvoicePdf(lastInvoice.id, '58mm')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  58mm Token Slip PDF
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handlePrintInvoicePdf(lastInvoice.id, '80mm')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  80mm PDF
                </button>
              </div>
            </div>
          )}

          <div className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-rose-200/70 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-rose-600" />
                <div>
                  <h2 className="text-base font-bold text-rose-950">
                    Next Bill • {nextTokenPreview}
                  </h2>
                  <p className="text-[11px] text-blue-700">
                    Mode: {orderType === 'COUNTER' ? 'Counter Dine' : 'Parcel Takeaway'}
                  </p>
                </div>
              </div>
              {totalUnits > 0 && (
                <button
                  type="button"
                  onClick={() => setCart({})}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                >
                  Clear All
                </button>
              )}
            </div>

            {errorMessage && (
              <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {errorMessage}
              </div>
            )}

            {cartEntries.length === 0 ? (
              <div className="py-8 text-center text-xs text-rose-800/70">
                Tap item tiles on the left to build an instant bill.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {cartEntries.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-white/85 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-rose-950">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatCurrency(product.price, currency)} × {quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => bumpQty(product.id, -1)}
                          className="rounded-lg border border-rose-200 bg-white p-1 text-rose-700"
                        >
                          {quantity === 1 ? (
                            <Trash2 className="h-3.5 w-3.5" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold text-rose-950">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => bumpQty(product.id, 1)}
                          className="rounded-lg bg-blue-600 p-1 text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Optional Discount & Customer */}
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="Disc (₹)"
                    className="rounded-xl border border-rose-200 bg-white/90 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer"
                    className="rounded-xl border border-rose-200 bg-white/90 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone"
                    className="rounded-xl border border-rose-200 bg-white/90 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Totals */}
                <div className="space-y-1 rounded-xl border border-blue-200/80 bg-blue-50/55 p-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal ({totalUnits} units)</span>
                    <span>{formatCurrency(totals.subtotal, currency)}</span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>
                        -{formatCurrency(totals.discountAmount, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>GST ({activeSettings?.taxMode ?? 'EXCLUSIVE'})</span>
                    <span>{formatCurrency(totals.taxAmount, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-blue-200/80 pt-1.5 text-base font-extrabold text-rose-950">
                    <span>Payable Total</span>
                    <span>{formatCurrency(totals.grandTotal, currency)}</span>
                  </div>
                </div>

                {/* Optional Counter UPI QR Toggle */}
                <button
                  type="button"
                  onClick={() => setShowUpiQr((v) => !v)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50/85 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  {showUpiQr ? 'Hide Customer UPI QR' : 'Show Customer UPI QR'}
                </button>

                {showUpiQr && (
                  <div className="flex flex-col items-center rounded-2xl border border-blue-200 bg-white p-3">
                    <BillQrSvg payload={quickUpiPayload} size={136} />
                    <p className="mt-1.5 text-xs font-bold text-blue-800">
                      Scan to Pay {formatCurrency(totals.grandTotal, currency)}
                    </p>
                  </div>
                )}

                {/* 1-Tap Pay Buttons */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCheckout('CASH')}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 px-2 py-2.5 text-xs font-bold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
                  >
                    <Banknote className="h-4 w-4" />
                    Cash Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckout('UPI')}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 px-2 py-2.5 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700"
                  >
                    <QrCode className="h-4 w-4" />
                    UPI Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckout('CARD')}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-rose-300 bg-white px-2 py-2.5 text-xs font-bold text-rose-900 shadow-xs hover:bg-rose-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    Card Paid
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recent Express Tokens */}
          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center justify-between border-b border-rose-200/70 pb-2.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-rose-950">
                  Recent Express Tokens
                </h3>
              </div>
              <Badge tone="sky">{expressInvoices.length}</Badge>
            </div>

            {expressInvoices.length === 0 ? (
              <p className="py-5 text-center text-xs text-slate-500">
                Completed counter &amp; parcel tokens will appear here.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {expressInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-white/85 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          {inv.tokenNumber}
                        </span>
                        <span className="truncate text-xs font-bold text-rose-950">
                          {inv.invoiceNumber}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {inv.orderMode === 'EXPRESS_PARCEL'
                          ? 'Parcel'
                          : 'Counter'}{' '}
                        • {formatCurrency(inv.grandTotal, currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={() => handlePrintInvoicePdf(inv.id, '58mm')}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                    >
                      <Download className="h-3 w-3" />
                      58mm
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
