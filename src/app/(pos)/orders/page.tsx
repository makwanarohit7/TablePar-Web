'use client';

import { ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatElapsedMinutes } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

export default function OrdersPage() {
  const router = useRouter();
  const {
    nowMs,
    activeSettings,
    tenantTables,
    tenantOrders,
    openOrGetTableOrder,
  } = usePosStore();

  const currency = activeSettings?.currency ?? 'INR';
  const activeOrders = tenantOrders.filter(
    (o) => o.status === 'OPEN' || o.status === 'SENT',
  );
  const completedOrders = tenantOrders
    .filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED')
    .slice(0, 10);

  const availableTables = tenantTables.filter(
    (t) =>
      t.isActive &&
      t.status === 'AVAILABLE' &&
      !activeOrders.some((o) => o.tableId === t.id),
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-600">
            Active table orders and quick order creation.
          </p>
        </div>

        {availableTables.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Open order on available table"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                openOrGetTableOrder(e.target.value);
                router.push(`/orders/${e.target.value}`);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
            >
              <option value="" disabled>
                + Open order on table...
              </option>
              {availableTables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tableNumber} ({t.capacity} seats)
                </option>
              ))}
            </select>
            <Link
              href="/tables"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" /> Tables
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Active Orders ({activeOrders.length})
        </h2>
        {activeOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No active orders right now. Select a table from{' '}
            <Link href="/tables" className="font-semibold text-slate-800 underline">
              Tables
            </Link>{' '}
            to open a new order.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeOrders.map((order) => {
              const table = tenantTables.find((t) => t.id === order.tableId);
              return (
                <Link
                  key={order.id}
                  href={`/orders/${order.tableId}`}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-slate-900">
                        {table?.tableNumber ?? 'Table'} • {order.orderNumber}
                      </span>
                      <Badge
                        tone={order.status === 'SENT' ? 'amber' : 'sky'}
                      >
                        {order.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Opened {formatElapsedMinutes(order.openedAt, nowMs)} ago •{' '}
                      {order.items.length} item(s)
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-semibold">
                    <span>{formatCurrency(order.grandTotal, currency)}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-700">
                      Edit / Bill <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Completed / Cancelled Orders
          </h2>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {completedOrders.map((order) => {
            const table = tenantTables.find((t) => t.id === order.tableId);
            return (
              <div
                key={order.id}
                className="flex items-center justify-between p-4 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {order.orderNumber} • {table?.tableNumber ?? '—'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.items.length} item(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {formatCurrency(order.grandTotal, currency)}
                  </p>
                  <Badge
                    tone={order.status === 'COMPLETED' ? 'emerald' : 'rose'}
                  >
                    {order.status}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Order #</th>
                <th className="px-4 py-2.5">Table</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Items</th>
                <th className="px-4 py-2.5 text-right">Grand Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {completedOrders.map((order) => {
                const table = tenantTables.find((t) => t.id === order.tableId);
                return (
                  <tr key={order.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {table?.tableNumber ?? '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        tone={order.status === 'COMPLETED' ? 'emerald' : 'rose'}
                      >
                        {order.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600">
                      {order.items.length}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatCurrency(order.grandTotal, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
