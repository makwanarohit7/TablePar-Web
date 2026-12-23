# Web Application (`web/`) — Structure & Technical Context

Next.js `16.5.1` (App Router, Turbopack, Tailwind CSS v4, TypeScript) restaurant POS, Admin, Floor, Kitchen Display, Reporting, and Platform Super Admin console styled with the Tablepar Crimson-Red & Cobalt Blue Glassmorphism UI (`TableParTheme`).

---

## 1. Directory & File Inventory

- `public/tablepar-logo.png` — `1024x1024` full-bleed Tablepar brand emblem.
- `src/app/icon.png` & `src/app/apple-icon.png` — Next.js App Router favicon (`256x256`) and Apple touch icon (`180x180`).
- `src/app/globals.css` — Soft mint ambient radial gradients, `.glass-card` backdrop blur class, and `@media print` overrides.
- `src/app/layout.tsx` — Root font configuration (`Geist`, `Geist_Mono`) and `PosStoreProvider` wrapper.
- `src/app/page.tsx` — Root POS & Super Admin launcher with active restaurant banner.
- `src/app/(auth)/login/page.tsx` — Staff sign-in form + one-click role & multi-tenant demo account switcher.
- `src/app/(auth)/forgot-password/page.tsx` — Password/PIN reset request view.
- `src/app/(pos)/layout.tsx` — Shared `AppShell` navigation layout for all operational POS routes.
- `src/app/(pos)/dashboard/page.tsx` — Revenue KPIs (`Today` / `7 Days` / `All Time`), payment breakdown, floor occupancy & recent invoices.
- `src/app/(pos)/tables/page.tsx` — 15-table interactive floor grid, 1s live occupied timers (rose highlight >= 45m), table CRUD, order transfer & order merge, plus Waiting Customer queue with party size & one-click table seating.
- `src/app/(pos)/orders/page.tsx` — Active table orders overview & quick order opener.
- `src/app/(pos)/orders/[tableId]/page.tsx` — Dynamic table ordering entry routing to `TableOrderScreen`.
- `src/app/(pos)/kitchen/page.tsx` — Live Kitchen Display System (`PENDING` -> `PREPARING` -> `READY`).
- `src/app/(pos)/qr-tables/page.tsx` — **Edition 2 Table QR Studio**: searchable QR grid for all tables, copy link, live preview link, and batch/single 6-up A4 Table QR Standees PDF export (`src/lib/table-qr-pdf.ts`).
- `src/app/(pos)/express/page.tsx` — **Edition 3 Fast-Food Express POS**: 2-tap Counter/Parcel billing, live GST calculation, 1-tap Cash/UPI/Card settlement, sequential `TOK-001` tokens & 58mm/80mm PDF slip download.
- `src/app/q/[slug]/[tableNumber]/page.tsx` & `src/components/qr/CustomerQrDiningView.tsx` — **Edition 2 Public Customer Table QR Dining App** (no login required): browse active menu, add dish notes, send order straight to Kitchen KDS, track cooking status, generate GST bill, pay via UPI Intent / QR, and download 80mm/A4 PDF receipt.
- `src/app/(pos)/invoices/page.tsx` — Filterable invoices table (`desktop`) & mobile card list (`md:hidden`).
- `src/app/(pos)/invoices/[id]/page.tsx` — Invoice detail wrapper loading `InvoiceDetailScreen`.
- `src/app/(pos)/reports/page.tsx` — Custom date-range sales filtering, payment totals, top selling items leaderboard & CSV download.
- `src/app/(pos)/settings/menu/page.tsx` — Categories & menu products CRUD with GST tax slab classifications and stock availability toggles.
- `src/app/(pos)/settings/staff/page.tsx` — Staff invitations, role reassignment (`OWNER`..`KITCHEN`), active/inactive toggles.
- `src/app/(pos)/settings/restaurant/page.tsx` — Outlet profile, logo upload/URL, brand colour, GSTIN, FSSAI No., UPI ID, invoice prefix, tax mode (`EXCLUSIVE`/`INCLUSIVE`), rounding, bill footer note & audit history table.
- `src/app/platform/page.tsx` — Platform Super Admin dashboard to onboard new restaurants (`POST`-equivalent in store) and toggle `ACTIVE`/`SUSPENDED` status.
- `src/components/layout/AppShell.tsx` — Full-width flush-left sticky sidebar (`w-56`), top bar, mobile slide-over drawer, and floating Green Glass `MobileBottomNav` (4 primary tabs + `More` toggle).
- `src/components/orders/TableOrderScreen.tsx` — Split Menu/Ticket desktop view & mobile segmented switcher, item notes, discount controls, audit-logged item removal, send to kitchen & invoice generation.
- `src/components/invoices/PrintableInvoice.tsx` — Thermal (`58mm`, `80mm`) and `A4` tax invoice preview with GST slab table, CGST/SGST split, amount in words & QR block.
- `src/components/invoices/BillQrSvg.tsx` — Pure synchronous `<svg>` QR renderer powered by `qrcode.create`.
- `src/components/invoices/InvoiceDetailScreen.tsx` — Payment recorder with quick-split helpers (`Full`, `1/2`, `1/3`, `1/4`), customer details editor, PDF download, print, text download & void audit modal.
- `src/components/ui/` — Reusable Green Glass `Badge.tsx`, `StatCard.tsx`, and responsive bottom-sheet `Modal.tsx`.
- `src/lib/` — Domain types (`types.ts`), initial fixtures (`seed-data.ts`), GST/timer math (`calculations.ts`), bill breakdown/QR helpers (`bill-helpers.ts`), PDF exporter (`bill-pdf.ts`), client state engine (`store.tsx`), and future API helper (`api-client.ts`).

---

## 2. Important Implementation Constraints

1. **Next.js 16 `cacheComponents: true`**:
   - Never invoke `new Date()` or `Date.now()` directly during Client Component render; always read `nowMs` from `usePosStore()`.
   - Always isolate `usePathname()` inside `<Suspense>`-wrapped subcomponents (`SidebarNav`, `MobileBottomNav`) inside `AppShell.tsx`.
2. **React 19 ESLint Compliance**:
   - Store state uses `useSyncExternalStore` in `store.tsx` rather than synchronous `setState` inside `useEffect`.
   - QR code previews render synchronously via SVG (`BillQrSvg.tsx`) so no async `useEffect` state updates are needed.

---

## 3. Commands

```bash
cd /Users/rohitmakwana/Desktop/Rohit/Tablepar/web
npm install
npm run lint
npm run build
npm run dev    # http://localhost:3000
```
