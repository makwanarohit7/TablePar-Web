'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!identifier.trim()) return;
    setSubmitted(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="mb-3 flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tablepar-logo.png"
            alt="Tablepar Logo"
            className="h-9 w-9 rounded-xl border border-rose-200 shadow-xs"
          />
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
            Arkabyte Tablepar POS
          </span>
        </div>
        <h1 className="text-xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your registered email or mobile number to request a reset link
          or temporary PIN from your restaurant admin.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Reset request recorded</p>
            <p className="mt-1 text-xs">
              If an account exists for <span className="font-medium">{identifier}</span>,
              password reset instructions have been dispatched.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-950/70">
                Email or Mobile Number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="staff@restaurant.in"
                className="mt-1.5 w-full rounded-xl border border-rose-200 bg-white/85 px-3.5 py-2.5 text-sm focus:border-rose-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-700/25 hover:from-rose-700 hover:to-red-800"
            >
              Send Reset Request
            </button>
          </form>
        )}

        <Link
          href="/login"
          className="mt-5 inline-block text-sm font-semibold text-rose-700 underline"
        >
          Back to login
        </Link>
      </div>
    </main>
  );
}
