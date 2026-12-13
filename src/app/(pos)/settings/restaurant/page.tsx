'use client';

import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { usePosStore } from '@/lib/store';
import type { Restaurant, RestaurantSetting, TaxMode } from '@/lib/types';

function RestaurantSettingsForm({
  restaurant,
  settings,
}: {
  restaurant: Restaurant;
  settings: RestaurantSetting;
}) {
  const { updateRestaurantProfileAndSettings } = usePosStore();

  const [name, setName] = useState(restaurant.name);
  const [phone, setPhone] = useState(restaurant.phone ?? '');
  const [email, setEmail] = useState(restaurant.email ?? '');
  const [address, setAddress] = useState(restaurant.address ?? '');
  const [gstin, setGstin] = useState(restaurant.gstin ?? '');
  const [fssaiNo, setFssaiNo] = useState(restaurant.fssaiNo ?? '');
  const [upiId, setUpiId] = useState(restaurant.upiId ?? '');
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(
    restaurant.invoiceFooterNote ?? '',
  );
  const [logoUrl, setLogoUrl] = useState(restaurant.logoUrl ?? '');
  const [brandColor, setBrandColor] = useState(restaurant.brandColor);

  const [currency, setCurrency] = useState(settings.currency);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix);
  const [taxMode, setTaxMode] = useState<TaxMode>(settings.taxMode);
  const [defaultTaxRate, setDefaultTaxRate] = useState(
    String(settings.defaultTaxRate),
  );
  const [enableRounding, setEnableRounding] = useState(settings.enableRounding);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleLogoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    updateRestaurantProfileAndSettings({
      restaurant: {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        gstin: gstin.trim(),
        fssaiNo: fssaiNo.trim() || undefined,
        upiId: upiId.trim() || undefined,
        invoiceFooterNote: invoiceFooterNote.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        brandColor,
      },
      settings: {
        currency,
        timezone,
        invoicePrefix: invoicePrefix.trim().toUpperCase() || 'INV',
        taxMode,
        defaultTaxRate: Number(defaultTaxRate) || 0,
        enableRounding,
      },
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  }

  return (
    <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Branding &amp; Business Details
        </h2>
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Display / Legal Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              FSSAI Lic No. (Optional)
            </label>
            <input
              type="text"
              value={fssaiNo}
              onChange={(e) => setFssaiNo(e.target.value)}
              placeholder="e.g. 11223344556677"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              UPI ID (For Bill Payment QR)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="merchant@okaxis"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Brand Colour
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-300 p-0.5"
              />
              <span className="text-xs font-mono text-slate-600">
                {brandColor}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Restaurant Logo (Upload or Image URL)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Restaurant logo preview"
                className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {name.slice(0, 2).toUpperCase() || 'AK'}
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoFileChange}
              className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold"
            />
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl('')}
                className="text-xs font-medium text-rose-600 underline"
              >
                Remove
              </button>
            )}
          </div>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://... or upload an image above"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Billing, Invoice &amp; Tax Rules
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Timezone
              </label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Invoice Prefix
              </label>
              <input
                type="text"
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Tax Mode
              </label>
              <select
                value={taxMode}
                onChange={(e) => setTaxMode(e.target.value as TaxMode)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="EXCLUSIVE">GST Exclusive</option>
                <option value="INCLUSIVE">GST Inclusive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Default Tax %
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={defaultTaxRate}
                onChange={(e) => setDefaultTaxRate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={enableRounding}
              onChange={(e) => setEnableRounding(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Round invoice grand total to nearest whole currency unit
          </label>
          <p className="text-xs text-slate-500">
            Next invoice number:{' '}
            <span className="font-semibold text-slate-800">
              {invoicePrefix}-
              {String(settings.nextInvoiceSeq).padStart(4, '0')}
            </span>
          </p>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Bill / PDF Footer Note
            </label>
            <input
              type="text"
              value={invoiceFooterNote}
              onChange={(e) => setInvoiceFooterNote(e.target.value)}
              placeholder="Thank you for dining with us! Visit again."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Settings saved
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
          >
            Save Settings
          </button>
        </div>
      </div>
    </form>
  );
}

export default function RestaurantSettingsPage() {
  const {
    activeRestaurant,
    activeRole,
    activeSettings,
    tenantAuditLogs,
  } = usePosStore();

  const canEdit = activeRole === 'OWNER' || activeRole === 'ADMIN';

  if (!canEdit) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Only Restaurant Owner or Admin accounts can modify branding, tax
          rules, and invoice numbering settings.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Restaurant Settings
        </h1>
        <p className="text-sm text-slate-600">
          Configure branding, contact details, GST/tax calculation mode, invoice
          numbering, and review sensitive audit logs.
        </p>
      </div>

      {activeRestaurant && activeSettings && (
        <RestaurantSettingsForm
          key={activeRestaurant.id}
          restaurant={activeRestaurant}
          settings={activeSettings}
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <ShieldAlert className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Audit Log History
          </h2>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {tenantAuditLogs.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">
              No audit records yet.
            </p>
          ) : (
            tenantAuditLogs.map((log) => (
              <div key={log.id} className="space-y-1 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {log.actorName}
                  </span>
                  <Badge tone="slate">{log.action}</Badge>
                </div>
                <p className="text-slate-700">
                  {log.entityType}: {log.entityId}
                </p>
                {log.reason && <p className="text-slate-600">{log.reason}</p>}
                <p className="text-[11px] text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Reason / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenantAuditLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-slate-500"
                  >
                    No audit records yet.
                  </td>
                </tr>
              ) : (
                tenantAuditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {log.actorName}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="slate">{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {log.entityType}: {log.entityId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {log.reason ?? '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
