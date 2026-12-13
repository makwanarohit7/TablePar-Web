'use client';

import {
  ArrowRight,
  Building2,
  LayoutDashboard,
  LogIn,
  UtensilsCrossed,
} from 'lucide-react';
import Link from 'next/link';
import { usePosStore } from '@/lib/store';

export default function HomePage() {
  const { currentUser, activeRestaurant, activeRole } = usePosStore();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6">
      <div className="glass-card w-full max-w-2xl rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/tablepar-logo.png"
              alt="Tablepar Logo"
              className="h-11 w-11 rounded-2xl border border-rose-200 shadow-sm"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Arkabyte Tablepar
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Restaurant POS Platform
              </p>
            </div>
          </div>
          {currentUser && (
            <span className="rounded-full border border-blue-300/70 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700">
              {currentUser.name} ({currentUser.isPlatformAdmin ? 'Super Admin' : activeRole})
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Multi-Tenant Restaurant Ordering &amp; Billing
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Crimson glass POS and admin console for table management, waitlist
          queue, order taking, GST invoicing, UPI QR bills, and daily sales.
        </p>

        {activeRestaurant && (
          <div className="mt-5 rounded-2xl border border-rose-200/70 bg-rose-50/60 p-4 text-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
              Active Restaurant Tenant
            </p>
            <p className="mt-1 font-semibold text-slate-900">
              {activeRestaurant.name}{' '}
              <span className="font-normal text-slate-500">
                ({activeRestaurant.slug})
              </span>
            </p>
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/tables"
            className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-3.5 text-sm font-semibold text-white shadow-md shadow-rose-700/25 hover:from-rose-700 hover:to-red-800"
          >
            <span className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4" />
              Open Tables POS
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard"
            className="flex items-center justify-between rounded-2xl border border-rose-200/80 bg-white/85 px-4 py-3.5 text-sm font-semibold text-slate-800 hover:bg-rose-50/70"
          >
            <span className="flex items-center gap-2 text-rose-800">
              <LayoutDashboard className="h-4 w-4" />
              Restaurant Dashboard
            </span>
            <ArrowRight className="h-4 w-4 text-rose-700" />
          </Link>
          <Link
            href="/login"
            className="flex items-center justify-between rounded-2xl border border-rose-200/80 bg-white/85 px-4 py-3.5 text-sm font-semibold text-slate-800 hover:bg-rose-50/70"
          >
            <span className="flex items-center gap-2 text-rose-800">
              <LogIn className="h-4 w-4" />
              Staff Login / Switch Role
            </span>
            <ArrowRight className="h-4 w-4 text-rose-700" />
          </Link>
          <Link
            href="/platform"
            className="flex items-center justify-between rounded-2xl border border-blue-200/80 bg-white/85 px-4 py-3.5 text-sm font-semibold text-slate-800 hover:bg-blue-50/70"
          >
            <span className="flex items-center gap-2 text-blue-700">
              <Building2 className="h-4 w-4" />
              Platform Super Admin
            </span>
            <ArrowRight className="h-4 w-4 text-blue-600" />
          </Link>
        </div>
      </div>
    </main>
  );
}
