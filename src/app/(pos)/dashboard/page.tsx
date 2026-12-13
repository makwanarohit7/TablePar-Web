'use client';

import {
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Receipt,
  Smartphone,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import {
  formatCurrency,
  formatLiveOccupiedDuration,
  isSameLocalDay,
} from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

export default function DashboardPage() {
  const {
    nowMs,
    activeRestaurant,
    activeRole,
    activeSettings,
    tenantTables,
    tenantOrders,
    tenantInvoices,
    tenantPayments,
    tenantWaitingList,
  } = usePosStore();

  const canViewDashboard =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';

  if (!canViewDashboard) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Daily sales dashboards are restricted to Owner, Admin, and Cashier
          roles.
        </p>
      </section>
    );
  }

  const currency = activeSettings?.currency ?? 'INR';
  const todayIso = new Date(nowMs).toISOString();

  const todaysInvoices = tenantInvoices.filter((inv) =>
    isSameLocalDay(inv.issuedAt, todayIso),
  );
  const validTodaysInvoices = todaysInvoices.filter((inv) => inv.status !== 'VOID');
  const voidedTodaysInvoices = todaysInvoices.filter((inv) => inv.status === 'VOID');

  const grossSales = validTodaysInvoices.reduce(
    (sum, inv) => sum + inv.grandTotal,
    0,
  );
  const paidAmount = validTodaysInvoices.reduce(
    (sum, inv) => sum + inv.paidAmount,
    0,
  );
  const outstandingAmount = Math.max(0, grossSales - paidAmount);
  const voidedAmount = voidedTodaysInvoices.reduce(
    (sum, inv) => sum + inv.grandTotal,
    0,
  );

  const todaysValidInvoiceIds = new Set(validTodaysInvoices.map((i) => i.id));
  const todaysPayments = tenantPayments.filter((p) =>
    todaysValidInvoiceIds.has(p.invoiceId),
  );

  const totalByMethod = (method: 'CASH' | 'UPI' | 'CARD' | 'OTHER') =>
    todaysPayments
      .filter((p) => p.method === method)
      .reduce((sum, p) => sum + p.amount, 0);

  const activeTablesCount = tenantTables.filter(
    (t) => t.isActive && t.status === 'OCCUPIED',
  ).length;
  const availableTablesCount = tenantTables.filter(
    (t) => t.isActive && t.status === 'AVAILABLE',
  ).length;
  const activeOrdersList = tenantOrders.filter(
    (o) => o.status === 'OPEN' || o.status === 'SENT',
  );
  const openOrdersCount = activeOrdersList.length;
  const waitingCount = tenantWaitingList.filter(
    (w) => w.status === 'WAITING',
  ).length;
  const longestOrder = activeOrdersList
    .slice()
    .sort(
      (a, b) =>
        new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime(),
    )[0];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Restaurant Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Today&apos;s sales summary for {activeRestaurant?.name ?? 'Restaurant'}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/tables"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-rose-700/20 hover:from-rose-700 hover:to-red-800"
          >
            <UtensilsCrossed className="h-4 w-4" />
            Tables Grid
          </Link>
          <Link
            href="/invoices"
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white/80 px-4 py-2 text-sm font-semibold text-rose-900 backdrop-blur-md hover:bg-rose-50"
          >
            <Receipt className="h-4 w-4 text-emerald-700" />
            All Invoices
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Today's Gross Sales"
          value={formatCurrency(grossSales, currency)}
          subtext={`${validTodaysInvoices.length} active invoice(s)`}
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <StatCard
          label="Collected (Paid)"
          value={formatCurrency(paidAmount, currency)}
          subtext="Cash + UPI + Card received"
          accent="blue"
          icon={<CheckCircle2 className="h-4 w-4 text-blue-600" />}
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(outstandingAmount, currency)}
          subtext="Unpaid & partial balance"
          accent="blue"
          icon={<Clock className="h-4 w-4 text-blue-600" />}
        />
        <StatCard
          label="Voided Today"
          value={formatCurrency(voidedAmount, currency)}
          subtext={`${voidedTodaysInvoices.length} cancelled/voided invoice(s)`}
          icon={<Ban className="h-4 w-4 text-rose-600" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">
            Payment Method Totals (Today)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-rose-800/80">
                <Wallet className="h-4 w-4" /> Cash
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrency(totalByMethod('CASH'), currency)}
              </p>
            </div>
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-blue-700">
                <Smartphone className="h-4 w-4" /> UPI
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrency(totalByMethod('UPI'), currency)}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-rose-800/80">
                <CreditCard className="h-4 w-4" /> Card / Other
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrency(
                  totalByMethod('CARD') + totalByMethod('OTHER'),
                  currency,
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Floor Snapshot
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Occupied Tables</span>
              <Badge tone="amber">{activeTablesCount}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Available Tables</span>
              <Badge tone="emerald">{availableTablesCount}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Open / Sent Orders</span>
              <Badge tone="sky">{openOrdersCount}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Waiting Customers</span>
              <Badge tone={waitingCount > 0 ? 'amber' : 'slate'}>
                {waitingCount}
              </Badge>
            </div>
            {longestOrder && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                <span className="text-slate-500">Longest Occupied</span>
                <span className="font-mono font-semibold text-amber-700">
                  {
                    tenantTables.find((t) => t.id === longestOrder.tableId)
                      ?.tableNumber
                  }{' '}
                  ({formatLiveOccupiedDuration(longestOrder.openedAt, nowMs)})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Invoices Today
          </h2>
          <Link
            href="/invoices"
            className="text-xs font-semibold text-slate-700 underline"
          >
            View all
          </Link>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {todaysInvoices.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No invoices generated today yet.
            </p>
          ) : (
            todaysInvoices.slice(0, 6).map((inv) => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {inv.invoiceNumber} • {inv.tableNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {inv.customerName ?? 'Walk-in Guest'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">
                    {formatCurrency(inv.grandTotal, currency)}
                  </p>
                  <Badge
                    tone={
                      inv.status === 'PAID'
                        ? 'emerald'
                        : inv.status === 'PARTIALLY_PAID'
                          ? 'amber'
                          : inv.status === 'VOID'
                            ? 'rose'
                            : 'slate'
                    }
                  >
                    {inv.status}
                  </Badge>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Invoice #</th>
                <th className="px-4 py-3 font-semibold">Table</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 text-right font-semibold">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {todaysInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No invoices generated today yet.
                  </td>
                </tr>
              ) : (
                todaysInvoices.slice(0, 6).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="text-slate-900 underline"
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {inv.tableNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {inv.customerName ?? 'Walk-in Guest'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          inv.status === 'PAID'
                            ? 'emerald'
                            : inv.status === 'PARTIALLY_PAID'
                              ? 'amber'
                              : inv.status === 'VOID'
                                ? 'rose'
                                : 'slate'
                        }
                      >
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(inv.grandTotal, currency)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(inv.paidAmount, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
