'use client';

import { Eye, Printer, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, isSameLocalDay } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';
import type { InvoiceStatus, PaymentMethod } from '@/lib/types';

export default function InvoicesListPage() {
  const { nowMs, activeRole, activeSettings, tenantInvoices, tenantPayments } =
    usePosStore();
  const currency = activeSettings?.currency ?? 'INR';
  const canViewInvoices =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InvoiceStatus>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [todayOnly, setTodayOnly] = useState(true);

  const todayIso = new Date(nowMs).toISOString();

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantInvoices.filter((inv) => {
      if (todayOnly && !isSameLocalDay(inv.issuedAt, todayIso)) return false;
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;

      if (methodFilter !== 'ALL') {
        const hasMethod = tenantPayments.some(
          (p) => p.invoiceId === inv.id && p.method === methodFilter,
        );
        if (!hasMethod) return false;
      }

      if (q) {
        const matchesNum = inv.invoiceNumber.toLowerCase().includes(q);
        const matchesName = inv.customerName?.toLowerCase().includes(q);
        const matchesPhone = inv.customerPhone?.toLowerCase().includes(q);
        const matchesTable = inv.tableNumber.toLowerCase().includes(q);
        if (!matchesNum && !matchesName && !matchesPhone && !matchesTable) {
          return false;
        }
      }

      return true;
    });
  }, [
    methodFilter,
    search,
    statusFilter,
    tenantInvoices,
    tenantPayments,
    todayIso,
    todayOnly,
  ]);

  if (!canViewInvoices) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Invoice management and payment records are restricted to Owner, Admin,
          and Cashier roles.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-600">
            Search invoices, filter by payment status or method, record payments,
            and reprint receipts.
          </p>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={todayOnly}
            onChange={(e) => setTodayOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Today&apos;s invoices only
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, table, customer name or phone..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by invoice status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | InvoiceStatus)
          }
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="UNPAID">Unpaid</option>
          <option value="VOID">Void</option>
        </select>

        <select
          aria-label="Filter by payment method"
          value={methodFilter}
          onChange={(e) =>
            setMethodFilter(e.target.value as 'ALL' | PaymentMethod)
          }
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="ALL">All Payment Methods</option>
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="CARD">Card</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      <div className="space-y-3 md:hidden">
        {filteredInvoices.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No invoices matched the selected filters.
          </div>
        ) : (
          filteredInvoices.map((inv) => {
            const invPayments = tenantPayments.filter(
              (p) => p.invoiceId === inv.id,
            );
            const methods = Array.from(
              new Set(invPayments.map((p) => p.method)),
            );
            return (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="glass-card block rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {inv.invoiceNumber} • {inv.tableNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {inv.customerName ?? 'Walk-in'} •{' '}
                      {new Date(inv.issuedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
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
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-500">
                    {methods.length > 0 ? methods.join(', ') : 'Unpaid'}
                  </span>
                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(inv.grandTotal, currency)}
                    </span>
                    <span className="ml-2 text-slate-500">
                      (Paid {formatCurrency(inv.paidAmount, currency)})
                    </span>
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      <div className="glass-card hidden overflow-hidden rounded-2xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Invoice #</th>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Table</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Methods</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 text-right font-semibold">Paid</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No invoices matched the selected filters.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const invPayments = tenantPayments.filter(
                    (p) => p.invoiceId === inv.id,
                  );
                  const methods = Array.from(
                    new Set(invPayments.map((p) => p.method)),
                  );

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(inv.issuedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {inv.tableNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {inv.customerName ?? 'Walk-in'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {methods.length > 0 ? methods.join(', ') : '—'}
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
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatCurrency(inv.grandTotal, currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatCurrency(inv.paidAmount, currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/invoices/${inv.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {inv.status === 'PAID' ? (
                            <>
                              <Printer className="h-3.5 w-3.5" /> View / Print
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Open / Pay
                            </>
                          )}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
