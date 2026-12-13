import { BillQrSvg } from '@/components/invoices/BillQrSvg';
import {
  amountToWords,
  buildBillQrData,
  computeInvoiceTaxBreakdown,
} from '@/lib/bill-helpers';
import { formatCurrency, round2 } from '@/lib/calculations';
import type { Invoice, Payment, Restaurant, RestaurantSetting } from '@/lib/types';

export type ReceiptPaperWidth = '58mm' | '80mm' | 'a4';

const widthClasses: Record<ReceiptPaperWidth, string> = {
  '58mm': 'max-w-[270px] p-4 text-[11px]',
  '80mm': 'max-w-[360px] p-5 text-xs',
  a4: 'max-w-xl p-6 text-xs',
};

export function PrintableInvoice({
  invoice,
  restaurant,
  settings,
  payments,
  paperWidth = '80mm',
}: {
  invoice: Invoice;
  restaurant: Restaurant;
  settings: RestaurantSetting | null;
  payments: Payment[];
  paperWidth?: ReceiptPaperWidth;
}) {
  const currency = settings?.currency ?? 'INR';
  const balance = round2(Math.max(0, invoice.grandTotal - invoice.paidAmount));
  const taxBreakdown = computeInvoiceTaxBreakdown(invoice, settings);
  const qrData = buildBillQrData({ invoice, restaurant, settings });
  const halfTax = round2(invoice.taxAmount / 2);

  return (
    <div
      className={`print-area mx-auto rounded-2xl border border-rose-200/80 bg-white shadow-sm ${widthClasses[paperWidth]}`}
    >
      <div className="border-b border-dashed border-slate-300 pb-4 text-center">
        {restaurant.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={restaurant.logoUrl}
            alt={restaurant.name}
            className="mx-auto mb-2 h-12 w-12 rounded-xl object-cover"
          />
        ) : (
          <div
            className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white"
            style={{ backgroundColor: restaurant.brandColor || '#059669' }}
          >
            {restaurant.name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <h2 className="text-lg font-bold text-slate-900">{restaurant.name}</h2>
        {restaurant.address && (
          <p className="mt-0.5 text-xs text-slate-600">{restaurant.address}</p>
        )}
        <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
          {restaurant.phone && <span>Ph: {restaurant.phone}</span>}
          {restaurant.email && <span>{restaurant.email}</span>}
        </div>
        {(restaurant.gstin || restaurant.fssaiNo) && (
          <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[11px] font-semibold text-slate-700">
            {restaurant.gstin && <span>GSTIN: {restaurant.gstin}</span>}
            {restaurant.fssaiNo && <span>FSSAI: {restaurant.fssaiNo}</span>}
          </div>
        )}
        <p className="mt-2 inline-block rounded-full bg-rose-50 px-3 py-0.5 text-[10px] font-bold tracking-wider text-rose-700 uppercase">
          {invoice.status === 'VOID' ? 'Voided Tax Invoice' : 'Tax Invoice'}
        </p>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-y-1 text-xs text-slate-700">
        <div>
          <span className="text-slate-500">Invoice:</span>{' '}
          <span className="font-semibold text-slate-900">
            {invoice.invoiceNumber}
          </span>
        </div>
        <div className="text-right">
          <span className="text-slate-500">Table:</span>{' '}
          <span className="font-semibold text-slate-900">
            {invoice.tableNumber}
          </span>
        </div>
        <div>
          <span className="text-slate-500">Order:</span>{' '}
          <span className="font-mono text-[11px]">{invoice.orderId.slice(0, 12)}</span>
        </div>
        <div className="text-right">
          <span className="text-slate-500">Status:</span>{' '}
          <span className="font-semibold">{invoice.status}</span>
        </div>
        <div className="col-span-2">
          <span className="text-slate-500">Date:</span>{' '}
          {new Date(invoice.issuedAt).toLocaleString()}
        </div>
        {invoice.cashierName && (
          <div className="col-span-2">
            <span className="text-slate-500">Billed By:</span>{' '}
            <span className="font-medium text-slate-800">{invoice.cashierName}</span>
          </div>
        )}
        {(invoice.customerName || invoice.customerPhone) && (
          <div className="col-span-2">
            <span className="text-slate-500">Customer:</span>{' '}
            <span className="font-medium text-slate-800">
              {invoice.customerName ?? 'Guest'}{' '}
              {invoice.customerPhone ? `(${invoice.customerPhone})` : ''}
            </span>
          </div>
        )}
      </div>

      {invoice.status === 'VOID' && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700">
          VOIDED INVOICE — {invoice.voidReason}
        </div>
      )}

      <table className="mt-3.5 w-full border-t border-b border-dashed border-slate-300 text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-left text-[11px] text-slate-500">
            <th className="py-1.5 font-medium">Item</th>
            <th className="py-1.5 text-right font-medium">Qty</th>
            <th className="py-1.5 text-right font-medium">Rate</th>
            <th className="py-1.5 text-right font-medium">GST</th>
            <th className="py-1.5 text-right font-medium">Amt</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoice.lineItemsSnapshot.map((item, idx) => (
            <tr key={`${item.productName}-${idx}`}>
              <td className="py-1.5 pr-2">
                <p className="font-medium text-slate-900">
                  {idx + 1}. {item.productName}
                </p>
                {item.notes && (
                  <p className="text-[10px] text-slate-500">Note: {item.notes}</p>
                )}
              </td>
              <td className="py-1.5 text-right">{item.quantity}</td>
              <td className="py-1.5 text-right">
                {formatCurrency(item.unitPrice, currency)}
              </td>
              <td className="py-1.5 text-right text-[10px] text-slate-500">
                {item.taxRate}%
              </td>
              <td className="py-1.5 text-right font-semibold text-slate-900">
                {formatCurrency(item.lineTotal, currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>
          Items: {taxBreakdown.itemCount} • Units: {taxBreakdown.totalQty}
        </span>
        <span>GST {settings?.taxMode === 'INCLUSIVE' ? 'Inclusive' : 'Exclusive'}</span>
      </div>

      <div className="mt-2.5 space-y-1 text-xs text-slate-700">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(invoice.subtotal, currency)}</span>
        </div>
        {invoice.discountAmount > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Discount</span>
            <span>-{formatCurrency(invoice.discountAmount, currency)}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>CGST</span>
          <span>{formatCurrency(halfTax, currency)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>SGST</span>
          <span>{formatCurrency(round2(invoice.taxAmount - halfTax), currency)}</span>
        </div>
        {invoice.roundOffAmount !== 0 && (
          <div className="flex justify-between text-slate-500">
            <span>Round off</span>
            <span>{formatCurrency(invoice.roundOffAmount, currency)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
          <span>Grand Total</span>
          <span>{formatCurrency(invoice.grandTotal, currency)}</span>
        </div>
        <p className="text-[10px] italic text-slate-500">
          In Words: {amountToWords(invoice.grandTotal, currency)}
        </p>
        <div className="flex justify-between text-emerald-700 font-medium">
          <span>Paid</span>
          <span>{formatCurrency(invoice.paidAmount, currency)}</span>
        </div>
        {balance > 0 && invoice.status !== 'VOID' && (
          <div className="flex justify-between font-semibold text-amber-700">
            <span>Balance Due</span>
            <span>{formatCurrency(balance, currency)}</span>
          </div>
        )}
      </div>

      {taxBreakdown.taxRows.length > 0 && (
        <div className="mt-3 border-t border-dashed border-slate-300 pt-2.5 text-[10px] text-slate-600">
          <p className="mb-1 font-semibold uppercase tracking-wide text-slate-700">
            GST Slab Summary
          </p>
          <div className="grid grid-cols-4 font-semibold text-slate-500">
            <span>Slab</span>
            <span className="text-right">Taxable</span>
            <span className="text-right">CGST</span>
            <span className="text-right">SGST</span>
          </div>
          {taxBreakdown.taxRows.map((row) => (
            <div key={row.taxRate} className="mt-0.5 grid grid-cols-4">
              <span>{row.taxRate}%</span>
              <span className="text-right">
                {formatCurrency(row.taxableValue, currency)}
              </span>
              <span className="text-right">
                {formatCurrency(row.cgstAmount, currency)}
              </span>
              <span className="text-right">
                {formatCurrency(row.sgstAmount, currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      {payments.length > 0 && (
        <div className="mt-3 border-t border-dashed border-slate-300 pt-2.5 text-[11px] text-slate-600">
          <p className="font-semibold text-slate-700">Payments</p>
          {payments.map((p) => (
            <div key={p.id} className="mt-1 flex justify-between">
              <span>
                {p.method}
                {p.reference ? ` (${p.reference})` : ''}
              </span>
              <span className="font-medium text-slate-800">
                {formatCurrency(p.amount, currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-col items-center rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 text-center">
        <BillQrSvg payload={qrData.payload} size={paperWidth === '58mm' ? 92 : 110} />
        <p className="mt-2 text-xs font-bold text-blue-700">{qrData.title}</p>
        <p className="mt-0.5 text-[10px] text-slate-600">{qrData.subtitle}</p>
      </div>

      <p className="mt-4 border-t border-dashed border-slate-300 pt-3 text-center text-[11px] text-slate-500">
        {restaurant.invoiceFooterNote ||
          `Thank you for dining with ${restaurant.name}!`}
        {invoice.reprintCount > 0 ? ` • Reprint #${invoice.reprintCount}` : ''}
      </p>
    </div>
  );
}
