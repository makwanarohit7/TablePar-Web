'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { usePosStore } from '@/lib/store';

const quickDemoAccounts = [
  {
    userId: 'user-owner',
    restaurantId: 'rest-demo-bistro',
    label: 'Owner / Admin',
    detail: 'Demo Bistro (Full access)',
    redirect: '/dashboard',
  },
  {
    userId: 'user-cashier',
    restaurantId: 'rest-demo-bistro',
    label: 'Cashier',
    detail: 'Demo Bistro (Billing & Payments)',
    redirect: '/invoices',
  },
  {
    userId: 'user-waiter',
    restaurantId: 'rest-demo-bistro',
    label: 'Waiter',
    detail: 'Demo Bistro (Tables & Orders)',
    redirect: '/tables',
  },
  {
    userId: 'user-kitchen',
    restaurantId: 'rest-demo-bistro',
    label: 'Kitchen Staff',
    detail: 'Demo Bistro (Order Tickets)',
    redirect: '/kitchen',
  },
  {
    userId: 'user-spice-owner',
    restaurantId: 'rest-spice-garden',
    label: 'Tenant B Owner',
    detail: 'Spice Garden (Tenant Isolation Test)',
    redirect: '/tables',
  },
  {
    userId: 'user-superadmin',
    restaurantId: 'rest-demo-bistro',
    label: 'Platform Super Admin',
    detail: 'Onboard & Manage Tenants',
    redirect: '/platform',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { loginWithIdentifier, loginAsDemoUser } = usePosStore();
  const [identifier, setIdentifier] = useState('owner@demo-bistro.local');
  const [password, setPassword] = useState('ChangeMe123!');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!password || password.length < 4) {
      setError('Password / PIN must be at least 4 characters.');
      return;
    }
    const res = loginWithIdentifier(identifier);
    if (!res.ok) {
      setError(res.error ?? 'Login failed');
      return;
    }
    router.push('/dashboard');
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="grid w-full max-w-4xl gap-5 md:grid-cols-2">
        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/tablepar-logo.png"
              alt="Tablepar Logo"
              className="h-10 w-10 rounded-xl border border-rose-200 shadow-xs"
            />
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Arkabyte Tablepar POS
            </p>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-600">
            Use your email, mobile number, or staff name with your password/PIN.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-950/70">
                Email or Mobile
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="owner@demo-bistro.local"
                className="mt-1.5 w-full rounded-xl border border-rose-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-950/70">
                Password / PIN
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-rose-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-600 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-700/20 hover:from-rose-700 hover:to-red-800"
            >
              Sign In
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs">
            <Link
              href="/forgot-password"
              className="font-semibold text-rose-700 underline hover:text-rose-900"
            >
              Forgot password?
            </Link>
            <Link href="/" className="text-slate-500 hover:text-slate-700">
              Back to home
            </Link>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <h2 className="text-base font-bold text-slate-900">
            Quick Role &amp; Multi-Tenant Switcher
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Jump straight into any role or verify tenant isolation between Demo
            Bistro and Spice Garden.
          </p>
          <div className="mt-4 space-y-2.5">
            {quickDemoAccounts.map((acc) => (
              <button
                key={acc.userId}
                type="button"
                onClick={() => {
                  loginAsDemoUser(acc.userId, acc.restaurantId);
                  router.push(acc.redirect);
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-rose-200/80 bg-white/75 px-3.5 py-2.5 text-left transition hover:border-rose-500 hover:bg-rose-50/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {acc.label}
                  </p>
                  <p className="text-xs text-slate-500">{acc.detail}</p>
                </div>
                <span className="text-xs font-bold text-rose-700">
                  Enter →
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-rose-200/70 pt-3">
            <Link
              href="/q/demo-bistro/T04"
              className="rounded-xl border border-blue-300/80 bg-blue-50/80 px-3 py-2 text-center text-xs font-bold text-blue-700 hover:bg-blue-100"
            >
              V2: QR Table T04 →
            </Link>
            <Link
              href="/express"
              className="rounded-xl border border-rose-300/80 bg-rose-50/80 px-3 py-2 text-center text-xs font-bold text-rose-800 hover:bg-rose-100"
            >
              V3: Fast-Food Bill →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
