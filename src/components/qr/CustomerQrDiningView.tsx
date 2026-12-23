'use client';

import {
  CheckCircle2,
  ChefHat,
  CreditCard,
  Download,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Search,
  Send,
  ShoppingBag,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BillQrSvg } from '@/components/invoices/BillQrSvg';
import { Badge } from '@/components/ui/Badge';
import { buildBillQrData } from '@/lib/bill-helpers';
import { downloadInvoicePdf } from '@/lib/bill-pdf';
import { formatCurrency } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

interface CartEntry {
  quantity: number;
  notes: string;
}

export function CustomerQrDiningView({
  slug,
  tableNumber,
}: {
  slug: string;
  tableNumber: string;
}) {
  const {
    hydrated,
    db,
    submitCustomerQrOrder,
    generateCustomerQrInvoice,
    recordCustomerQrPayment,
  } = usePosStore();

  const restaurant = useMemo(
    () =>
      db.restaurants.find(
        (r) => r.slug.toLowerCase() === decodeURIComponent(slug).toLowerCase(),
      ) ?? null,
    [db.restaurants, slug],
  );

  const settings = useMemo(
    () =>
      restaurant
        ? db.settings.find((s) => s.restaurantId === restaurant.id) ?? null
        : null,
    [db.settings, restaurant],
  );

  const table = useMemo(
    () =>
      restaurant
        ? db.tables.find(
            (t) =>
              t.restaurantId === restaurant.id &&
              t.tableNumber.toLowerCase() ===
                decodeURIComponent(tableNumber).toLowerCase(),
          ) ?? null
        : null,
    [db.tables, restaurant, tableNumber],
  );

  const categories = useMemo(
    () =>
      restaurant
        ? db.categories
            .filter((c) => c.restaurantId === restaurant.id && c.isActive)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [db.categories, restaurant],
  );

  const products = useMemo(
    () =>
      restaurant
        ? db.products.filter(
            (p) => p.restaurantId === restaurant.id && p.isActive,
          )
        : [],
    [db.products, restaurant],
  );

  const activeOrder = useMemo(
    () =>
      restaurant && table
        ? db.orders.find(
            (o) =>
              o.restaurantId === restaurant.id &&
              o.tableId === table.id &&
              (o.status === 'OPEN' || o.status === 'SENT'),
          ) ?? null
        : null,
    [db.orders, restaurant, table],
  );

  const [lastSettledInvoiceId, setLastSettledInvoiceId] = useState<string | null>(
    null,
  );

  const activeInvoice = useMemo(() => {
    if (!restaurant) return null;
    if (activeOrder) {
      const orderInv = db.invoices.find(
        (i) =>
          i.restaurantId === restaurant.id &&
          i.orderId === activeOrder.id &&
          i.status !== 'VOID',
      );
      if (orderInv) return orderInv;
    }
    if (lastSettledInvoiceId) {
      return (
        db.invoices.find(
          (i) => i.restaurantId === restaurant.id && i.id === lastSettledInvoiceId,
        ) ?? null
      );
    }
    return null;
  }, [activeOrder, db.invoices, lastSettledInvoiceId, restaurant]);

  const invoicePayments = useMemo(
    () =>
      activeInvoice
        ? db.payments.filter((p) => p.invoiceId === activeInvoice.id)
        : [],
    [activeInvoice, db.payments],
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const currency = settings?.currency ?? 'INR';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (availableOnly && !p.isAvailable) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [availableOnly, products, searchQuery, selectedCategoryId]);

  const cartItemsList = useMemo(() => {
    return Object.entries(cart)
      .filter(([, entry]) => entry.quantity > 0)
      .map(([productId, entry]) => {
        const product = products.find((p) => p.id === productId);
        return product ? { product, ...entry } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cart, products]);

  const cartCount = cartItemsList.reduce((sum, x) => sum + x.quantity, 0);
  const cartEstimatedTotal = cartItemsList.reduce(
    (sum, x) => sum + x.product.price * x.quantity,
    0,
  );

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) => {
      const current = prev[productId] ?? { quantity: 0, notes: '' };
      const nextQty = Math.max(0, current.quantity + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: { ...current, quantity: nextQty } };
    });
  }

  function updateCartNote(productId: string, notes: string) {
    setCart((prev) => {
      const current = prev[productId];
      if (!current) return prev;
      return { ...prev, [productId]: { ...current, notes } };
    });
  }

  function handlePlaceQrOrder() {
    if (!restaurant || !table || cartItemsList.length === 0) return;
    setErrorMessage(null);
    const res = submitCustomerQrOrder({
      restaurantId: restaurant.id,
      tableNumber: table.tableNumber,
      items: cartItemsList.map((entry) => ({
        productId: entry.product.id,
        quantity: entry.quantity,
        notes: entry.notes.trim() || undefined,
      })),
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      orderNotes: orderNotes.trim() || undefined,
    });
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Could not place QR order.');
      return;
    }
    setCart({});
    setOrderNotes('');
    setLastSettledInvoiceId(null);
    setStatusMessage(
      `Order sent to Kitchen for ${table.tableNumber}! You can add more dishes anytime.`,
    );
  }

  function handleGenerateBill() {
    if (!restaurant || !activeOrder) return;
    setErrorMessage(null);
    const res = generateCustomerQrInvoice({
      restaurantId: restaurant.id,
      orderId: activeOrder.id,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
    });
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Could not generate bill.');
      return;
    }
    if (res.id) {
      setLastSettledInvoiceId(res.id);
    }
    setStatusMessage('Final GST Bill ready! Scan UPI QR below to pay.');
  }

  function handleCustomerPay(method: 'UPI' | 'CARD') {
    if (!restaurant || !activeInvoice) return;
    setErrorMessage(null);
    const due = Math.max(0, activeInvoice.grandTotal - activeInvoice.paidAmount);
    if (due <= 0) return;
    setLastSettledInvoiceId(activeInvoice.id);
    const res = recordCustomerQrPayment({
      restaurantId: restaurant.id,
      invoiceId: activeInvoice.id,
      method,
      amount: due,
      reference:
        method === 'UPI' ? `QR-UPI-${table?.tableNumber ?? 'TBL'}` : 'QR-CARD',
    });
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Payment confirmation failed.');
      return;
    }
    setStatusMessage(
      `Payment received via ${method}! Thank you for dining with ${restaurant.name}.`,
    );
  }

  async function handleDownloadBillPdf(paperWidth: '80mm' | 'a4') {
    if (!activeInvoice || !restaurant) return;
    setDownloadingPdf(true);
    try {
      await downloadInvoicePdf({
        invoice: activeInvoice,
        restaurant,
        settings,
        payments: invoicePayments,
        paperWidth,
      });
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-sm text-rose-800/75">
        Loading digital table menu...
      </div>
    );
  }

  if (!restaurant || !table) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="glass-card max-w-md rounded-3xl p-7 text-center">
          <Image
            src="/tablepar-logo.png"
            alt="Tablepar Logo"
            width={44}
            height={44}
            className="mx-auto h-11 w-11 rounded-2xl object-cover shadow-xs"
          />
          <h1 className="mt-4 text-lg font-bold text-rose-950">
            Table QR Not Found
          </h1>
          <p className="mt-2 text-sm text-rose-900/75">
            We couldn&apos;t match table <strong>{tableNumber}</strong> at{' '}
            <strong>{slug}</strong>. Try opening the Table QR Studio or Demo
            Bistro table T04.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/q/demo-bistro/T04"
              className="rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-xs font-semibold text-white"
            >
              Open Demo Table T04
            </Link>
            <Link
              href="/qr-tables"
              className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700"
            >
              Table QR Studio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const qrBillData = activeInvoice
    ? buildBillQrData({
        invoice: activeInvoice,
        restaurant,
        settings,
      })
    : null;
  const dueAmount = activeInvoice
    ? Math.max(0, activeInvoice.grandTotal - activeInvoice.paidAmount)
    : 0;

  return (
    <div className="min-h-screen pb-28">
      {/* Sticky Customer Topbar */}
      <header className="glass-topbar sticky top-0 z-30 px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src="/tablepar-logo.png"
              alt="Tablepar Logo"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-rose-950">
                {restaurant.name}
              </p>
              <p className="truncate text-[11px] font-medium text-blue-700">
                Tablepar QR Self-Order • {table.name} ({table.capacity} Seats)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge tone="sky">
              <QrCode className="mr-1 h-3 w-3" />
              {table.tableNumber}
            </Badge>
            <Link
              href="/qr-tables"
              className="hidden rounded-xl border border-rose-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-rose-900 hover:bg-rose-50 sm:inline-flex"
            >
              Staff Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 pt-5 lg:grid-cols-12">
        {/* Left: Digital Menu */}
        <div className="space-y-4 lg:col-span-7">
          <div className="glass-card rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/80 bg-blue-50/85 px-3 py-1 text-[11px] font-bold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Scan • Order to Kitchen • Pay UPI
              </div>
              <button
                type="button"
                onClick={() => setAvailableOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  availableOnly
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-white/85 text-rose-900'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                In Stock Only
              </button>
            </div>

            {/* Search */}
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-rose-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, beverages, desserts..."
                className="w-full rounded-xl border border-rose-200/80 bg-white/90 py-2.5 pr-3 pl-9 text-sm text-rose-950 placeholder:text-rose-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Category Chips */}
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
                All Menu
              </button>
              {categories.map((cat) => (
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

          {/* Feedback */}
          {statusMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/90 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}
          {errorMessage && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {errorMessage}
            </div>
          )}

          {/* Dishes List */}
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredProducts.map((product) => {
              const qtyInCart = cart[product.id]?.quantity ?? 0;
              return (
                <div
                  key={product.id}
                  className={`glass-card flex flex-col justify-between rounded-2xl p-4 ${
                    !product.isAvailable ? 'opacity-60' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-rose-950">
                        {product.name}
                      </h3>
                      <span className="shrink-0 text-sm font-extrabold text-rose-900">
                        {formatCurrency(product.price, currency)}
                      </span>
                    </div>
                    {product.description && (
                      <p className="mt-1.5 text-xs text-rose-900/70">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-rose-100 pt-2.5">
                    <span className="text-[11px] text-slate-500">
                      GST {product.taxRate}%
                    </span>

                    {!product.isAvailable ? (
                      <Badge tone="rose">Sold Out</Badge>
                    ) : qtyInCart === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, 1)}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:from-rose-700 hover:to-red-800"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50/90 px-1.5 py-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQty(product.id, -1)}
                          className="rounded-lg bg-white p-1 text-rose-700 shadow-xs"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold text-blue-900">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQty(product.id, 1)}
                          className="rounded-lg bg-blue-600 p-1 text-white shadow-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {qtyInCart > 0 && (
                    <input
                      type="text"
                      value={cart[product.id]?.notes ?? ''}
                      onChange={(e) =>
                        updateCartNote(product.id, e.target.value)
                      }
                      placeholder="Spice / Jain / less oil note..."
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white/90 px-2.5 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Table Bag + Live Kitchen Status + Bill & UPI Pay */}
        <div className="space-y-4 lg:col-span-5">
          {/* New Items Cart */}
          <div className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-rose-200/70 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-rose-600" />
                <h2 className="text-base font-bold text-rose-950">
                  Your Table Tray ({cartCount})
                </h2>
              </div>
              <Badge tone="rose">{table.tableNumber}</Badge>
            </div>

            {cartItemsList.length === 0 ? (
              <p className="py-5 text-center text-xs text-rose-800/70">
                Tap <strong>+ Add</strong> on any dish to build your table order.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {cartItemsList.map((entry) => (
                    <div
                      key={entry.product.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-white/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-rose-950">
                          {entry.quantity}x {entry.product.name}
                        </p>
                        {entry.notes && (
                          <p className="truncate text-[11px] text-blue-700">
                            Note: {entry.notes}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-xs font-bold text-rose-900">
                        {formatCurrency(
                          entry.product.price * entry.quantity,
                          currency,
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name (optional)"
                    className="rounded-xl border border-rose-200 bg-white/90 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Mobile for E-Bill"
                    className="rounded-xl border border-rose-200 bg-white/90 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Kitchen instructions (e.g. Serve starters first)"
                  className="w-full rounded-xl border border-blue-200 bg-white/90 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                />

                <div className="flex items-center justify-between text-sm font-bold text-rose-950">
                  <span>Tray Est. Total (excl. GST)</span>
                  <span>{formatCurrency(cartEstimatedTotal, currency)}</span>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceQrOrder}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-3 text-sm font-bold text-white shadow-md shadow-rose-500/25 transition hover:from-rose-700 hover:to-red-800"
                >
                  <Send className="h-4 w-4" />
                  Place Order to Kitchen ({cartCount} items)
                </button>
              </div>
            )}
          </div>

          {/* Live Kitchen Order Status & Bill Request */}
          {activeOrder && (
            <div className="glass-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 border-b border-blue-200/70 pb-3">
                <div className="flex items-center gap-2">
                  <ChefHat className="h-4 w-4 text-blue-600" />
                  <div>
                    <h3 className="text-sm font-bold text-rose-950">
                      Live Table Order • {activeOrder.orderNumber}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Sent directly to Kitchen Display
                    </p>
                  </div>
                </div>
                <Badge
                  tone={
                    activeOrder.kitchenStatus === 'READY'
                      ? 'emerald'
                      : activeOrder.kitchenStatus === 'PREPARING'
                        ? 'amber'
                        : 'sky'
                  }
                >
                  {activeOrder.kitchenStatus}
                </Badge>
              </div>

              <div className="mt-3 space-y-1.5">
                {activeOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs text-rose-950"
                  >
                    <span>
                      {item.quantity}x {item.productNameSnapshot}
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(
                        item.unitPriceSnapshot * item.quantity,
                        currency,
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 border-t border-rose-100 pt-2.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(activeOrder.subtotal, currency)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST</span>
                  <span>{formatCurrency(activeOrder.taxAmount, currency)}</span>
                </div>
                <div className="mt-1 flex justify-between text-sm font-extrabold text-rose-950">
                  <span>Table Total</span>
                  <span>{formatCurrency(activeOrder.grandTotal, currency)}</span>
                </div>
              </div>

              {!activeInvoice && (
                <button
                  type="button"
                  onClick={handleGenerateBill}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
                >
                  <Receipt className="h-4 w-4" />
                  Request Bill &amp; Pay via UPI
                </button>
              )}
            </div>
          )}

          {/* Invoice & UPI Payment Card */}
          {activeInvoice && (
            <div className="glass-card rounded-2xl border-blue-300/80 p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-blue-200/80 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-rose-950">
                    Bill {activeInvoice.invoiceNumber}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {table.tableNumber} •{' '}
                    {activeInvoice.status === 'PAID'
                      ? 'Paid & Verified'
                      : 'Scan UPI QR or choose payment'}
                  </p>
                </div>
                <Badge
                  tone={
                    activeInvoice.status === 'PAID'
                      ? 'emerald'
                      : activeInvoice.status === 'PARTIALLY_PAID'
                        ? 'amber'
                        : 'rose'
                  }
                >
                  {activeInvoice.status}
                </Badge>
              </div>

              <div className="mt-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Grand Total</span>
                  <span className="font-bold text-rose-950">
                    {formatCurrency(activeInvoice.grandTotal, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Paid</span>
                  <span className="font-semibold text-emerald-700">
                    {formatCurrency(activeInvoice.paidAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-blue-700">
                  <span>Balance Due</span>
                  <span>{formatCurrency(dueAmount, currency)}</span>
                </div>
              </div>

              {qrBillData && (
                <div className="mt-4 flex flex-col items-center rounded-2xl border border-blue-200/90 bg-white/95 p-4 text-center">
                  <BillQrSvg payload={qrBillData.payload} size={148} />
                  <p className="mt-2 text-xs font-bold text-blue-800">
                    {qrBillData.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {qrBillData.subtitle}
                  </p>

                  {qrBillData.mode === 'UPI_PAY' && (
                    <a
                      href={qrBillData.payload}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Open UPI App (GPay / PhonePe)
                    </a>
                  )}
                </div>
              )}

              {dueAmount > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCustomerPay('UPI')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:from-blue-700 hover:to-indigo-700"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Confirm UPI Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomerPay('CARD')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:from-rose-700 hover:to-red-800"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Confirm Card Paid
                  </button>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handleDownloadBillPdf('80mm')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  80mm Receipt PDF
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handleDownloadBillPdf('a4')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/75 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  A4 Tax PDF
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Floating Tray Bar */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-rose-200/90 bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-rose-950">
                {cartCount} dish{cartCount > 1 ? 'es' : ''} in tray
              </p>
              <p className="text-xs font-extrabold text-blue-700">
                {formatCurrency(cartEstimatedTotal, currency)} + GST
              </p>
            </div>
            <button
              type="button"
              onClick={handlePlaceQrOrder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-500/25"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Send to Kitchen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
