'use client';

import {
  ArrowLeft,
  CheckCircle,
  Minus,
  Plus,
  Receipt,
  Search,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatLiveOccupiedDuration } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

export function TableOrderScreen({ tableId }: { tableId: string }) {
  const router = useRouter();
  const {
    nowMs,
    activeRole,
    activeSettings,
    tenantTables,
    tenantCategories,
    tenantProducts,
    tenantOrders,
    openOrGetTableOrder,
    addItemToOrder,
    updateOrderItemQty,
    updateOrderItemNotes,
    updateOrderDetails,
    updateOrderStatus,
    generateInvoiceFromOrder,
  } = usePosStore();

  const currency = activeSettings?.currency ?? 'INR';
  const canApplyDiscount =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';
  const canGenerateInvoice =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';

  const table = tenantTables.find((t) => t.id === tableId);
  const activeOrder = tenantOrders.find(
    (o) =>
      o.tableId === tableId && (o.status === 'OPEN' || o.status === 'SENT'),
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'MENU' | 'TICKET'>('MENU');

  const activeCategories = useMemo(
    () => tenantCategories.filter((c) => c.isActive),
    [tenantCategories],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenantProducts.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [searchQuery, selectedCategoryId, tenantProducts]);

  if (!table) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">
          Table not found in active restaurant
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Tenant isolation prevents accessing tables belonging to another
          restaurant.
        </p>
        <Link
          href="/tables"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Tables
        </Link>
      </section>
    );
  }

  function handleAddProduct(productId: string) {
    setActionMessage(null);
    const order = activeOrder ?? openOrGetTableOrder(tableId);
    if (!order) return;
    addItemToOrder(order.id, productId);
  }

  function handleSendOrder() {
    if (!activeOrder) return;
    updateOrderStatus(activeOrder.id, 'SENT');
    setActionMessage('Order sent to kitchen.');
  }

  function handleGenerateInvoice() {
    if (!activeOrder) return;
    const res = generateInvoiceFromOrder(activeOrder.id, {
      name: customerName,
      phone: customerPhone,
    });
    if (!res.ok || !res.id) {
      setActionMessage(res.error ?? 'Could not generate invoice');
      return;
    }
    router.push(`/invoices/${res.id}`);
  }

  function handleCancelOrder() {
    if (!activeOrder) return;
    updateOrderStatus(activeOrder.id, 'CANCELLED', cancelReason);
    setCancelModalOpen(false);
    router.push('/tables');
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/tables"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                Table {table.tableNumber}
              </h1>
              {activeOrder && (
                <Badge tone={activeOrder.status === 'SENT' ? 'amber' : 'sky'}>
                  {activeOrder.orderNumber} • {activeOrder.status}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {table.capacity} seats • Tax mode:{' '}
              {activeSettings?.taxMode ?? 'EXCLUSIVE'}
              {activeOrder
                ? ` • Occupied: ${formatLiveOccupiedDuration(activeOrder.openedAt, nowMs)}`
                : ''}
            </p>
          </div>
        </div>

        <select
          aria-label="Jump to another table"
          value={table.id}
          onChange={(e) => router.push(`/orders/${e.target.value}`)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          {tenantTables
            .filter((t) => t.isActive)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.tableNumber} ({t.status})
              </option>
            ))}
        </select>
      </div>

      {/* Mobile Menu / Ticket Switcher */}
      <div className="sticky top-[54px] z-20 grid grid-cols-2 gap-1.5 rounded-2xl border border-rose-200/80 bg-white/85 p-1.5 shadow-sm shadow-rose-950/5 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('MENU')}
          className={`rounded-xl py-2 text-xs font-semibold transition ${
            mobilePane === 'MENU'
              ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-rose-50'
          }`}
        >
          Menu ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('TICKET')}
          className={`rounded-xl py-2 text-xs font-semibold transition ${
            mobilePane === 'TICKET'
              ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-rose-50'
          }`}
        >
          Ticket ({activeOrder?.items.length ?? 0}) •{' '}
          {formatCurrency(activeOrder?.grandTotal ?? 0, currency)}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Categories & Menu Items */}
        <div
          className={`space-y-4 lg:col-span-7 ${
            mobilePane === 'MENU' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-rose-700/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu items..."
                className="w-full rounded-xl border border-rose-200/80 bg-white/80 py-2 pr-3 pl-9 text-sm backdrop-blur-md focus:border-rose-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-rose-200/70 bg-white/65 p-1.5 backdrop-blur-md sm:flex-wrap sm:overflow-visible">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('ALL')}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategoryId === 'ALL'
                  ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-rose-50'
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
                    ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-rose-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                disabled={!product.isAvailable}
                onClick={() => handleAddProduct(product.id)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left backdrop-blur-xl transition ${
                  product.isAvailable
                    ? 'border-rose-200/80 bg-white/80 shadow-xs hover:border-rose-500 hover:bg-rose-50/40'
                    : 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {product.name}
                    </p>
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(product.price, currency)}
                    </span>
                  </div>
                  {product.description && (
                    <p className="mt-1 text-xs text-slate-500">
                      {product.description}
                    </p>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Tax: {product.taxRate}% ({product.taxType})
                  </span>
                  <span
                    className={`font-semibold ${
                      product.isAvailable ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {product.isAvailable ? '+ Add' : 'Out of stock'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Order Cart & Totals */}
        <div
          className={`lg:col-span-5 ${
            mobilePane === 'TICKET' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="glass-card sticky top-20 rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Current Order Ticket
              </h2>
              {activeOrder && (
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancel Order
                </button>
              )}
            </div>

            {actionMessage && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-rose-800">
                <CheckCircle className="h-4 w-4" />
                {actionMessage}
              </div>
            )}

            {!activeOrder || activeOrder.items.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Tap menu items on the left to add them to {table.tableNumber}.
              </p>
            ) : (
              <>
                <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto pr-1">
                  {activeOrder.items.map((item) => (
                    <div key={item.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.productNameSnapshot}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatCurrency(item.unitPriceSnapshot, currency)} ×{' '}
                            {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderItemQty(activeOrder.id, item.id, -1)
                            }
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            aria-label="Decrease quantity"
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderItemQty(activeOrder.id, item.id, 1)
                            }
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={item.notes ?? ''}
                          onChange={(e) =>
                            updateOrderItemNotes(
                              activeOrder.id,
                              item.id,
                              e.target.value,
                            )
                          }
                          placeholder="Item note (e.g. less spicy)..."
                          className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                        />
                        <span className="text-xs font-semibold text-slate-900">
                          {formatCurrency(item.lineTotal, currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                  <input
                    type="text"
                    value={activeOrder.notes ?? ''}
                    onChange={(e) =>
                      updateOrderDetails(activeOrder.id, {
                        notes: e.target.value,
                      })
                    }
                    placeholder="Order / kitchen notes..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Customer name (opt.)"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Mobile (optional)"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  {canApplyDiscount && (
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <label className="text-xs font-medium text-slate-600">
                        Discount ({currency})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={activeOrder.discountAmount}
                        onChange={(e) =>
                          updateOrderDetails(activeOrder.id, {
                            discountAmount: Number(e.target.value) || 0,
                          })
                        }
                        className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-right text-xs font-semibold"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(activeOrder.subtotal, currency)}</span>
                  </div>
                  {activeOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>
                        -{formatCurrency(activeOrder.discountAmount, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>
                      Tax ({activeSettings?.taxMode === 'INCLUSIVE' ? 'Incl.' : 'Excl.'})
                    </span>
                    <span>{formatCurrency(activeOrder.taxAmount, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                    <span>Grand Total</span>
                    <span>{formatCurrency(activeOrder.grandTotal, currency)}</span>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleSendOrder}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-blue-50/75 px-3 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100/80"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {activeOrder.status === 'SENT'
                      ? 'Update Kitchen'
                      : 'Send Order'}
                  </button>

                  <button
                    type="button"
                    disabled={!canGenerateInvoice}
                    onClick={handleGenerateInvoice}
                    title={
                      canGenerateInvoice
                        ? 'Create invoice snapshot'
                        : 'Only Cashier/Admin/Owner can generate invoices'
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3 py-2.5 text-xs font-semibold text-white shadow-sm shadow-rose-700/20 hover:from-rose-700 hover:to-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Generate Invoice
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={cancelModalOpen}
        title="Cancel Order"
        onClose={() => setCancelModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Cancelling will free Table {table.tableNumber} and record an audit
            entry.
          </p>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Keep Order
            </button>
            <button
              type="button"
              onClick={handleCancelOrder}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Confirm Cancel
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
