'use client';

import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Printer,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  PrintableInvoice,
  type ReceiptPaperWidth,
} from '@/components/invoices/PrintableInvoice';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { downloadInvoicePdf } from '@/lib/bill-pdf';
import { formatCurrency, round2 } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';
import type { PaymentMethod } from '@/lib/types';

export function InvoiceDetailScreen({ invoiceId }: { invoiceId: string }) {
  const {
    activeRestaurant,
    activeRole,
    activeSettings,
    tenantInvoices,
    tenantPayments,
    updateInvoiceCustomer,
    recordPayment,
    incrementReprintCount,
    voidInvoice,
  } = usePosStore();

  const invoice = tenantInvoices.find((i) => i.id === invoiceId);
  const currency = activeSettings?.currency ?? 'INR';
  const canVoid =
    activeRole === 'OWNER' || activeRole === 'ADMIN' || activeRole === 'CASHIER';

  const payments = tenantPayments.filter((p) => p.invoiceId === invoiceId);
  const remaining = invoice
    ? round2(Math.max(0, invoice.grandTotal - invoice.paidAmount))
    : 0;

  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [amount, setAmount] = useState(() =>
    remaining > 0 ? String(remaining) : '',
  );
  const [reference, setReference] = useState('');
  const [paymentMsg, setPaymentMsg] = useState<string | null>(null);
  const [paymentErr, setPaymentErr] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(
    invoice?.customerName ?? '',
  );
  const [customerPhone, setCustomerPhone] = useState(
    invoice?.customerPhone ?? '',
  );

  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [paperWidth, setPaperWidth] = useState<ReceiptPaperWidth>('a4');

  if (!invoice || !activeRestaurant) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">
          Invoice not found in active restaurant
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Tenant isolation blocks cross-restaurant invoice access.
        </p>
        <Link
          href="/invoices"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Invoices
        </Link>
      </section>
    );
  }

  function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setPaymentErr(null);
    setPaymentMsg(null);
    const parsed = Number(amount);
    const res = recordPayment({
      invoiceId: invoice.id,
      method,
      amount: parsed,
      reference,
    });
    if (!res.ok) {
      setPaymentErr(res.error ?? 'Failed to record payment');
      return;
    }
    const nextRemaining = round2(Math.max(0, remaining - parsed));
    setAmount(nextRemaining > 0 ? String(nextRemaining) : '');
    setReference('');
    setPaymentMsg('Payment recorded.');
  }

  function handlePrint() {
    if (!invoice) return;
    incrementReprintCount(invoice.id);
    window.print();
  }

  async function handleShare() {
    if (!invoice || !activeRestaurant) return;
    const summary = `${activeRestaurant.name} | Invoice ${invoice.invoiceNumber} | Total: ${formatCurrency(invoice.grandTotal, currency)} | Status: ${invoice.status}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: invoice.invoiceNumber, text: summary });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(summary);
      setShareToast('Invoice summary copied to clipboard.');
      window.setTimeout(() => setShareToast(null), 3000);
    }
  }

  async function handleDownloadPdf() {
    if (!invoice || !activeRestaurant) return;
    setPdfGenerating(true);
    try {
      await downloadInvoicePdf({
        invoice,
        restaurant: activeRestaurant,
        settings: activeSettings,
        payments,
        paperWidth,
      });
      setShareToast(`PDF ${invoice.invoiceNumber}-${paperWidth}.pdf generated.`);
      window.setTimeout(() => setShareToast(null), 3500);
    } finally {
      setPdfGenerating(false);
    }
  }

  function handleDownloadReceipt() {
    if (!invoice || !activeRestaurant) return;
    const halfTax = round2(invoice.taxAmount / 2);
    const lines = invoice.lineItemsSnapshot.map(
      (it, idx) =>
        `${idx + 1}. ${it.quantity}x ${it.productName} (${formatCurrency(it.unitPrice, currency)}, ${it.taxRate}% GST) = ${formatCurrency(it.lineTotal, currency)}`,
    );
    const content = [
      activeRestaurant.name,
      activeRestaurant.address ?? '',
      activeRestaurant.phone ? `Ph: ${activeRestaurant.phone}` : '',
      activeRestaurant.gstin ? `GSTIN: ${activeRestaurant.gstin}` : '',
      activeRestaurant.fssaiNo ? `FSSAI: ${activeRestaurant.fssaiNo}` : '',
      '----------------------------------------',
      `Invoice: ${invoice.invoiceNumber}   Table: ${invoice.tableNumber}`,
      `Date: ${new Date(invoice.issuedAt).toLocaleString()}`,
      `Status: ${invoice.status}`,
      invoice.cashierName ? `Billed By: ${invoice.cashierName}` : '',
      invoice.customerName || invoice.customerPhone
        ? `Customer: ${invoice.customerName ?? 'Guest'} ${invoice.customerPhone ?? ''}`.trim()
        : '',
      '----------------------------------------',
      ...lines,
      '----------------------------------------',
      `Subtotal:    ${formatCurrency(invoice.subtotal, currency)}`,
      ...(invoice.discountAmount > 0
        ? [`Discount:    -${formatCurrency(invoice.discountAmount, currency)}`]
        : []),
      `CGST:        ${formatCurrency(halfTax, currency)}`,
      `SGST:        ${formatCurrency(round2(invoice.taxAmount - halfTax), currency)}`,
      `Grand Total: ${formatCurrency(invoice.grandTotal, currency)}`,
      `Paid:        ${formatCurrency(invoice.paidAmount, currency)}`,
      ...(activeRestaurant.upiId ? [`UPI ID:      ${activeRestaurant.upiId}`] : []),
      '----------------------------------------',
      activeRestaurant.invoiceFooterNote ||
        `Thank you for dining with ${activeRestaurant.name}!`,
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleVoid(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    const res = voidInvoice(invoice.id, voidReason);
    if (!res.ok) {
      setVoidError(res.error ?? 'Could not void invoice');
      return;
    }
    setVoidModalOpen(false);
  }

  return (
    <section className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                Invoice {invoice.invoiceNumber}
              </h1>
              <Badge
                tone={
                  invoice.status === 'PAID'
                    ? 'emerald'
                    : invoice.status === 'PARTIALLY_PAID'
                      ? 'amber'
                      : invoice.status === 'VOID'
                        ? 'rose'
                        : 'slate'
                }
              >
                {invoice.status}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Table {invoice.tableNumber} • Issued{' '}
              {new Date(invoice.issuedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="inline-flex overflow-hidden rounded-xl border border-rose-200/80 bg-white/80 p-0.5 backdrop-blur-md">
            {(['58mm', '80mm', 'a4'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold uppercase transition ${
                  paperWidth === w
                    ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white'
                    : 'text-slate-600 hover:bg-rose-50'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={pdfGenerating}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800 disabled:opacity-60"
          >
            <FileText className="h-4 w-4" />
            {pdfGenerating ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50"
          >
            <Printer className="h-4 w-4" />
            {invoice.reprintCount > 0 ? 'Reprint' : 'Print'}
          </button>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50"
          >
            <Download className="h-4 w-4" /> Text
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100/70"
          >
            <Share2 className="h-4 w-4" /> Share
          </button>
          {canVoid && invoice.status !== 'VOID' && (
            <button
              type="button"
              onClick={() => {
                setVoidReason('');
                setVoidError(null);
                setVoidModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Ban className="h-4 w-4" /> Void Invoice
            </button>
          )}
        </div>
      </div>

      {shareToast && (
        <div className="no-print rounded-lg border border-rose-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-rose-800">
          {shareToast}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <PrintableInvoice
            invoice={invoice}
            restaurant={activeRestaurant}
            settings={activeSettings}
            payments={payments}
            paperWidth={paperWidth}
          />
        </div>

        <div className="no-print space-y-5 lg:col-span-6">
          {invoice.status !== 'VOID' && remaining > 0 && (
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <CreditCard className="h-4 w-4 text-emerald-700" /> Record Payment
                </h2>
                <span className="text-sm font-bold text-amber-700">
                  Due: {formatCurrency(remaining, currency)}
                </span>
              </div>

              <form onSubmit={handleRecordPayment} className="mt-4 space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {(['CASH', 'UPI', 'CARD', 'OTHER'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        method === m
                          ? 'border-rose-600 bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                          : 'border-rose-200/80 bg-white/80 text-slate-700 hover:bg-rose-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600">
                      Amount ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={remaining}
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder={String(remaining)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600">
                      Reference / UTR (Optional)
                    </label>
                    <input
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="UPI ref or last 4 digits"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {paymentErr && (
                  <p className="text-xs font-medium text-rose-600">
                    {paymentErr}
                  </p>
                )}
                {paymentMsg && (
                  <p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> {paymentMsg}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAmount(String(remaining))}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Full
                  </button>
                  {[2, 3, 4].map((ways) => (
                    <button
                      key={ways}
                      type="button"
                      onClick={() =>
                        setAmount(String(round2(remaining / ways)))
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      1/{ways}
                    </button>
                  ))}
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
                  >
                    Save Payment
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              Customer Details (Optional)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Mobile Number"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                updateInvoiceCustomer(invoice.id, customerName, customerPhone)
              }
              className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Update Customer Details
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              Payment History
            </h2>
            {payments.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No payments recorded yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.method}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(p.paidAt).toLocaleString()}
                        {p.reference ? ` • ${p.reference}` : ''}
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-700">
                      {formatCurrency(p.amount, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={voidModalOpen}
        title={`Void Invoice ${invoice.invoiceNumber}`}
        onClose={() => setVoidModalOpen(false)}
      >
        <form onSubmit={handleVoid} className="space-y-4">
          <p className="text-sm text-slate-600">
            Voided invoices remain permanently visible in reports and audit logs
            (never silently deleted).
          </p>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Void Reason (Required)
            </label>
            <input
              type="text"
              required
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="e.g. Wrong items billed / customer cancelled"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {voidError && (
            <p className="text-xs font-medium text-rose-600">{voidError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVoidModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Confirm Void
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
