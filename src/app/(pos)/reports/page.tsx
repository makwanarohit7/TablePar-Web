'use client';

import { Download, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import {
  computePaymentMethodTotals,
  computeTopSellingItems,
  formatCurrency,
  formatYmd,
  isWithinDateRange,
} from '@/lib/calculations';
import { usePosStore } from '@/lib/store';

export default function ReportsPage() {
  const {
    nowMs,
    activeRole,
    activeRestaurant,
    activeSettings,
    tenantInvoices,
    tenantPayments,
  } = usePosStore();

  const todayYmd = formatYmd(nowMs);
  const weekAgoYmd = formatYmd(nowMs - 6 * 86_400_000);

  const [fromDate, setFromDate] = useState(todayYmd);
  const [toDate, setToDate] = useState(todayYmd);

  const currency = activeSettings?.currency ?? 'INR';
  const canView =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';

  const filteredInvoices = useMemo(
    () =>
      tenantInvoices.filter((inv) =>
        isWithinDateRange(inv.issuedAt, fromDate, toDate),
      ),
    [fromDate, tenantInvoices, toDate],
  );

  const validInvoices = useMemo(
    () => filteredInvoices.filter((i) => i.status !== 'VOID'),
    [filteredInvoices],
  );
  const voidInvoices = useMemo(
    () => filteredInvoices.filter((i) => i.status === 'VOID'),
    [filteredInvoices],
  );

  const grossSales = validInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const paidAmount = validInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const outstanding = Math.max(0, grossSales - paidAmount);
  const voidedTotal = voidInvoices.reduce((s, i) => s + i.grandTotal, 0);

  const methodTotals = useMemo(
    () => computePaymentMethodTotals(filteredInvoices, tenantPayments),
    [filteredInvoices, tenantPayments],
  );

  const topItems = useMemo(
    () => computeTopSellingItems(filteredInvoices),
    [filteredInvoices],
  );

  if (!canView) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Sales reports are restricted to Owner, Admin, and Cashier roles.
        </p>
      </section>
    );
  }

  function handleExportCsv() {
    const header = [
      'Invoice Number',
      'Issued At',
      'Table',
      'Customer',
      'Status',
      'Subtotal',
      'Discount',
      'Tax',
      'Grand Total',
      'Paid Amount',
    ];
    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.issuedAt,
      inv.tableNumber,
      inv.customerName ?? 'Walk-in',
      inv.status,
      inv.subtotal.toFixed(2),
      inv.discountAmount.toFixed(2),
      inv.taxAmount.toFixed(2),
      inv.grandTotal.toFixed(2),
      inv.paidAmount.toFixed(2),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRestaurant?.slug ?? 'restaurant'}-sales-${fromDate || 'all'}-to-${toDate || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Sales &amp; Date-Wise Reports
          </h1>
          <p className="text-sm text-slate-600">
            Analyze sales, payment collection, voided bills, and top-selling
            dishes across any date range.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="glass-card flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setFromDate(todayYmd);
              setToDate(todayYmd);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              setFromDate(weekAgoYmd);
              setToDate(todayYmd);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            All Time
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <label className="text-xs font-semibold text-slate-600">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <label className="text-xs font-semibold text-slate-600">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Gross Sales"
          value={formatCurrency(grossSales, currency)}
          subtext={`${validInvoices.length} valid invoice(s)`}
        />
        <StatCard
          label="Collected"
          value={formatCurrency(paidAmount, currency)}
          subtext={`Cash ${formatCurrency(methodTotals.CASH, currency)} • UPI ${formatCurrency(methodTotals.UPI, currency)}`}
          accent="blue"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(outstanding, currency)}
          subtext={`Card/Other ${formatCurrency(methodTotals.CARD + methodTotals.OTHER, currency)}`}
          accent="blue"
        />
        <StatCard
          label="Voided"
          value={formatCurrency(voidedTotal, currency)}
          subtext={`${voidInvoices.length} voided invoice(s)`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <TrendingUp className="h-4 w-4 text-emerald-700" /> Top Selling Items
          </h2>
          {topItems.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No sold items in selected range.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 text-sm">
              {topItems.slice(0, 10).map((item) => (
                <div
                  key={item.productName}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} sold
                    </p>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(item.revenue, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Invoices in Range ({filteredInvoices.length})
          </h2>
          {filteredInvoices.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No invoices in selected date range.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 text-sm">
              {filteredInvoices.slice(0, 10).map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="font-semibold text-slate-900 underline"
                    >
                      {inv.invoiceNumber}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {inv.tableNumber} •{' '}
                      {new Date(inv.issuedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        inv.status === 'PAID'
                          ? 'emerald'
                          : inv.status === 'VOID'
                            ? 'rose'
                            : 'amber'
                      }
                    >
                      {inv.status}
                    </Badge>
                    <span className="font-semibold">
                      {formatCurrency(inv.grandTotal, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
