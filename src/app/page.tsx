import {
  ArrowRight,
  ChefHat,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const editions = [
  {
    badge: 'Edition 1 • Full Dine-In POS',
    title: 'Captain App + Web Admin POS',
    description:
      'Complete restaurant operating system with Captain mobile app, live table occupied timers, customer waitlist queue, Kitchen Display (KDS), GST invoices, and 80mm/A4 PDF bills.',
    ctaLabel: 'Open Dine-In Tables',
    ctaHref: '/tables',
    secondaryLabel: 'Owner Dashboard',
    secondaryHref: '/dashboard',
    accent: 'crimson' as const,
    highlights: [
      'Captain mobile + Web POS live floor map',
      'Transfer / Merge tables & live occupied duration',
      'Multi-tenant Super Admin & audit trail',
    ],
  },
  {
    badge: 'Edition 2 • Table QR Self-Order & Pay',
    title: 'Scan Table QR → Order → UPI Pay',
    description:
      'Place a branded Crimson & Cobalt QR standee on every hotel table. Guests scan to browse veg/non-veg menu, send orders straight to Kitchen KDS, track live cooking status, and pay via UPI QR.',
    ctaLabel: 'Try Live Table T04 QR',
    ctaHref: '/q/demo-bistro/T04',
    secondaryLabel: 'Table QR Studio & PDF',
    secondaryHref: '/qr-tables',
    accent: 'cobalt' as const,
    highlights: [
      'No waiter required — zero app download for guests',
      'Printable 6-up A4 Table QR Standees PDF export',
      'Direct UPI Intent link + GST receipt PDF',
    ],
  },
  {
    badge: 'Edition 3 • Fast-Food Express',
    title: 'Single Shop 2-Tap Quick Bill',
    description:
      'Built for fast-food stalls, chaat, cafes & takeaway counters. Zero table map: tap item tiles (+1), pick Counter or Parcel, settle Cash/UPI/Card in 1 tap, and print 58mm token slip.',
    ctaLabel: 'Launch Express Counter',
    ctaHref: '/express',
    secondaryLabel: 'Role Switcher & Login',
    secondaryHref: '/login',
    accent: 'crimson' as const,
    highlights: [
      'Auto sequential Token # (TOK-001, TOK-002...)',
      'Instant Cash / UPI QR / Card 1-tap settlement',
      '58mm & 80mm thermal slip PDF download',
    ],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Hero */}
        <header className="glass-card rounded-3xl p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <Image
                  src="/tablepar-logo.png"
                  alt="Tablepar Logo"
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-2xl object-cover shadow-md shadow-rose-500/20"
                  priority
                />
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/80 bg-blue-50/85 px-3 py-1 text-[11px] font-bold text-blue-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    Tablepar 3-in-1 Hospitality Suite • Crimson &amp; Cobalt Edition
                  </div>
                  <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-rose-950 sm:text-4xl">
                    Tablepar Restaurant Platform
                  </h1>
                </div>
              </div>

              <p className="max-w-2xl text-sm leading-relaxed text-rose-900/80 sm:text-base">
                One unified platform powering <strong>Full Dine-In Hotels</strong>,{' '}
                <strong>Self-Ordering QR Tables</strong>, and{' '}
                <strong>2-Tap Fast-Food Express Counters</strong> — with GST
                compliance, live Kitchen KDS, UPI QR payments, and thermal PDF billing.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-rose-600/25 transition hover:from-rose-700 hover:to-red-800"
                >
                  Open Staff Login &amp; Switcher
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/q/demo-bistro/T04"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700"
                >
                  <QrCode className="h-4 w-4" />
                  Live Customer Table QR (T04)
                </Link>
                <Link
                  href="/express"
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white/85 px-5 py-3 text-sm font-bold text-rose-900 shadow-xs transition hover:bg-rose-50"
                >
                  <Zap className="h-4 w-4 text-rose-600" />
                  Fast-Food Express POS
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:w-80 shrink-0">
              <Link
                href="/kitchen"
                className="rounded-2xl border border-rose-200/80 bg-white/85 p-3.5 transition hover:border-rose-400"
              >
                <ChefHat className="h-5 w-5 text-rose-600" />
                <p className="mt-2 text-xs font-bold text-rose-950">Kitchen KDS</p>
                <p className="text-[11px] text-rose-800/70">POS + QR tickets</p>
              </Link>
              <Link
                href="/qr-tables"
                className="rounded-2xl border border-blue-200/80 bg-blue-50/75 p-3.5 transition hover:border-blue-400"
              >
                <QrCode className="h-5 w-5 text-blue-600" />
                <p className="mt-2 text-xs font-bold text-blue-950">QR Standees</p>
                <p className="text-[11px] text-blue-800/75">Batch PDF cards</p>
              </Link>
              <Link
                href="/invoices"
                className="rounded-2xl border border-blue-200/80 bg-blue-50/75 p-3.5 transition hover:border-blue-400"
              >
                <Receipt className="h-5 w-5 text-blue-600" />
                <p className="mt-2 text-xs font-bold text-blue-950">GST Invoices</p>
                <p className="text-[11px] text-blue-800/75">58/80mm &amp; A4 PDF</p>
              </Link>
              <Link
                href="/platform"
                className="rounded-2xl border border-rose-200/80 bg-white/85 p-3.5 transition hover:border-rose-400"
              >
                <ShieldCheck className="h-5 w-5 text-rose-600" />
                <p className="mt-2 text-xs font-bold text-rose-950">Super Admin</p>
                <p className="text-[11px] text-rose-800/70">Multi-tenant HQ</p>
              </Link>
            </div>
          </div>
        </header>

        {/* 3 Editions Grid */}
        <section className="grid gap-5 lg:grid-cols-3">
          {editions.map((ed) => {
            const isCobalt = ed.accent === 'cobalt';
            return (
              <article
                key={ed.badge}
                className={`glass-card flex flex-col justify-between rounded-3xl p-6 ${
                  isCobalt ? 'border-blue-300/80' : 'border-rose-200/90'
                }`}
              >
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                      isCobalt
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-rose-300 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {isCobalt ? (
                      <Smartphone className="h-3.5 w-3.5" />
                    ) : (
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                    )}
                    {ed.badge}
                  </span>

                  <h2 className="mt-3 text-xl font-extrabold text-rose-950">
                    {ed.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-rose-900/80 sm:text-sm">
                    {ed.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-rose-100 pt-3">
                    {ed.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs font-medium text-slate-700"
                      >
                        <span
                          className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                            isCobalt ? 'bg-blue-600' : 'bg-rose-600'
                          }`}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-2">
                  <Link
                    href={ed.ctaHref}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition ${
                      isCobalt
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                        : 'bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-700 hover:to-red-800'
                    }`}
                  >
                    {ed.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={ed.secondaryHref}
                    className="inline-flex items-center justify-center rounded-xl border border-rose-200/90 bg-white/85 px-4 py-2 text-xs font-semibold text-rose-900 transition hover:bg-rose-50"
                  >
                    {ed.secondaryLabel}
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
