'use client';

import { CheckCircle2, ChefHat, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatElapsedMinutes } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

export default function KitchenPage() {
  const { nowMs, tenantOrders, tenantTables, updateKitchenStatus } =
    usePosStore();

  const kitchenOrders = tenantOrders.filter(
    (o) =>
      (o.status === 'SENT' || o.status === 'OPEN') && o.items.length > 0,
  );

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kitchen Tickets</h1>
        <p className="text-sm text-slate-600">
          Incoming table orders and preparation progress.
        </p>
      </div>

      {kitchenOrders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No pending kitchen tickets.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {kitchenOrders.map((order) => {
            const table = tenantTables.find((t) => t.id === order.tableId);
            const kStatus = order.kitchenStatus ?? 'PENDING';

            return (
              <div
                key={order.id}
                className="glass-card flex flex-col justify-between rounded-2xl p-4"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {table?.tableNumber ?? 'Table'} • {order.orderNumber}
                      </h2>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />{' '}
                        {formatElapsedMinutes(order.openedAt, nowMs)} ago
                      </p>
                    </div>
                    <Badge
                      tone={
                        kStatus === 'READY'
                          ? 'emerald'
                          : kStatus === 'PREPARING'
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {kStatus}
                    </Badge>
                  </div>

                  {order.notes && (
                    <p className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800">
                      Note: {order.notes}
                    </p>
                  )}

                  <ul className="mt-3 space-y-2 text-sm">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">
                            {item.quantity}× {item.productNameSnapshot}
                          </span>
                          {item.notes && (
                            <p className="text-xs text-slate-500">
                              → {item.notes}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => updateKitchenStatus(order.id, 'PENDING')}
                    className={`rounded-xl border px-2 py-1.5 text-xs font-semibold ${
                      kStatus === 'PENDING'
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-rose-200/80 bg-white/80 text-slate-600'
                    }`}
                  >
                    Queued
                  </button>
                  <button
                    type="button"
                    onClick={() => updateKitchenStatus(order.id, 'PREPARING')}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                      kStatus === 'PREPARING'
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <ChefHat className="h-3 w-3" /> Prep
                  </button>
                  <button
                    type="button"
                    onClick={() => updateKitchenStatus(order.id, 'READY')}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                      kStatus === 'READY'
                        ? 'border-rose-600 bg-emerald-600 text-white'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
