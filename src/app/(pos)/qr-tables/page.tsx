'use client';

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  Search,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { BillQrSvg } from '@/components/invoices/BillQrSvg';
import { Badge } from '@/components/ui/Badge';
import { usePosStore } from '@/lib/store';
import { buildTableQrUrl, downloadTableQrStandeesPdf } from '@/lib/table-qr-pdf';

const subscribeNoop = () => () => {};

export default function QrTablesPage() {
  const { activeRestaurant, tenantTables, tenantOrders } = usePosStore();

  const browserOrigin = useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin,
    () => 'https://tablepar.app',
  );

  const [customOrigin, setCustomOrigin] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const effectiveOrigin = customOrigin.trim() || browserOrigin;

  const activeTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenantTables
      .filter((t) => t.isActive)
      .filter((t) => {
        if (!q) return true;
        return (
          t.tableNumber.toLowerCase().includes(q) ||
          (t.name ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [searchQuery, tenantTables]);

  if (!activeRestaurant) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center text-sm text-rose-800/80">
        Select an active restaurant to manage Table QR Standees.
      </div>
    );
  }

  async function handleCopyUrl(tableId: string, url: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopiedTableId(tableId);
      window.setTimeout(() => setCopiedTableId(null), 2000);
    }
  }

  async function handleExportAllPdf() {
    if (!activeRestaurant || activeTables.length === 0) return;
    setExportingPdf(true);
    try {
      await downloadTableQrStandeesPdf({
        restaurant: activeRestaurant,
        tables: activeTables,
        originUrl: effectiveOrigin,
      });
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleExportSinglePdf(tableId: string) {
    if (!activeRestaurant) return;
    const table = activeTables.find((t) => t.id === tableId);
    if (!table) return;
    setExportingPdf(true);
    try {
      await downloadTableQrStandeesPdf({
        restaurant: activeRestaurant,
        tables: [table],
        originUrl: effectiveOrigin,
        filenameSuffix: table.tableNumber.toLowerCase(),
      });
    } finally {
      setExportingPdf(false);
    }
  }

  const qrOrdersCount = tenantOrders.filter(
    (o) => o.source === 'QR_MENU' && (o.status === 'OPEN' || o.status === 'SENT'),
  ).length;

  return (
    <section className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/80 bg-blue-50/80 px-3 py-1 text-[11px] font-bold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              Tablepar Edition 2 • Table QR Self-Order & Pay
            </div>
            <h1 className="text-2xl font-bold text-rose-950">
              Table QR Studio & Standees
            </h1>
            <p className="max-w-2xl text-sm text-rose-900/75">
              Print Crimson &amp; Cobalt QR standees for every table in{' '}
              <span className="font-semibold text-rose-950">
                {activeRestaurant.name}
              </span>
              . Guests scan at the table to browse menu, order straight to Kitchen
              KDS, and pay via UPI without waiting for a captain.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/q/${activeRestaurant.slug}/${activeTables[0]?.tableNumber ?? 'T01'}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300/80 bg-blue-50/85 px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-xs transition hover:bg-blue-100"
            >
              <ExternalLink className="h-4 w-4" />
              Preview Customer QR Menu
            </Link>
            <button
              type="button"
              disabled={exportingPdf || activeTables.length === 0}
              onClick={handleExportAllPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-500/25 transition hover:from-rose-700 hover:to-red-800 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exportingPdf
                ? 'Generating PDF...'
                : `Download All (${activeTables.length}) QR PDF`}
            </button>
          </div>
        </div>

        {/* Filter + Base URL */}
        <div className="mt-5 grid gap-3 border-t border-rose-200/70 pt-4 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-rose-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table (e.g. T04, Table 1)..."
              className="w-full rounded-xl border border-rose-200/80 bg-white/85 py-2 pr-3 pl-9 text-sm text-rose-950 placeholder:text-rose-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <input
              type="url"
              value={customOrigin}
              onChange={(e) => setCustomOrigin(e.target.value)}
              placeholder={`QR Host URL (default: ${browserOrigin})`}
              className="w-full rounded-xl border border-blue-200/80 bg-white/85 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 sm:col-span-2">
            <Badge tone="sky">
              <UtensilsCrossed className="mr-1 h-3 w-3" />
              {qrOrdersCount} Active QR
            </Badge>
          </div>
        </div>
      </div>

      {/* Table QR Cards Grid */}
      {activeTables.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-rose-800/75">
          No tables match your filter. Add or activate tables in Restaurant
          Settings.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {activeTables.map((table) => {
            const qrUrl = buildTableQrUrl(
              effectiveOrigin,
              activeRestaurant.slug,
              table.tableNumber,
            );
            const relativeCustomerPath = `/q/${encodeURIComponent(
              activeRestaurant.slug,
            )}/${encodeURIComponent(table.tableNumber)}`;
            const activeQrOrder = tenantOrders.find(
              (o) =>
                o.tableId === table.id &&
                (o.status === 'OPEN' || o.status === 'SENT'),
            );
            const isCopied = copiedTableId === table.id;

            return (
              <div
                key={table.id}
                className="glass-card flex flex-col justify-between rounded-2xl p-4 transition hover:border-rose-400"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-700 text-xs font-bold text-white shadow-xs">
                        {table.tableNumber}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-rose-950">
                          {table.name ?? `Table ${table.tableNumber}`}
                        </p>
                        <p className="text-[11px] text-rose-800/70">
                          {table.capacity} Seats • {table.status}
                        </p>
                      </div>
                    </div>
                    {activeQrOrder?.source === 'QR_MENU' ? (
                      <Badge tone="sky">QR Active</Badge>
                    ) : (
                      <Badge tone="rose">
                        <QrCode className="mr-1 h-3 w-3" />
                        Ready
                      </Badge>
                    )}
                  </div>

                  {/* QR Preview */}
                  <div className="mt-4 flex flex-col items-center rounded-xl border border-blue-200/80 bg-white/95 p-3">
                    <BillQrSvg payload={qrUrl} size={132} />
                    <p className="mt-2 text-center text-[11px] font-semibold text-blue-700">
                      Scan to Order &amp; Pay UPI
                    </p>
                    <p className="mt-0.5 max-w-full truncate text-[10px] text-slate-500">
                      {relativeCustomerPath}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(table.id, qrUrl)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200/80 bg-white/80 px-2.5 py-2 text-xs font-semibold text-rose-900 transition hover:bg-rose-50"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportSinglePdf(table.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-blue-200/80 bg-blue-50/75 px-2.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    1-Table PDF
                  </button>
                  <Link
                    href={relativeCustomerPath}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:from-blue-700 hover:to-indigo-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open {table.tableNumber} Customer Menu
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
