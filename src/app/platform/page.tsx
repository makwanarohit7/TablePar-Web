'use client';

import { Building2, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { usePosStore } from '@/lib/store';

function PlatformAdminContent() {
  const router = useRouter();
  const {
    db,
    currentUser,
    createRestaurantTenant,
    toggleRestaurantStatus,
    switchRestaurant,
  } = usePosStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [brandColor, setBrandColor] = useState('#0f172a');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!currentUser?.isPlatformAdmin) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Platform Super Admin Only</h1>
        <p className="mt-1 text-sm">
          Sign in as Platform Super Admin on the Login page to onboard new
          restaurant tenants or suspend tenant access.
        </p>
      </section>
    );
  }

  const activeCount = db.restaurants.filter((r) => r.status === 'ACTIVE').length;
  const suspendedCount = db.restaurants.filter(
    (r) => r.status === 'SUSPENDED',
  ).length;

  function handleCreateTenant(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = createRestaurantTenant({
      name,
      slug: slug || name,
      phone,
      email,
      address,
      brandColor,
      ownerName,
      ownerEmail,
      ownerPhone,
    });
    if (!res.ok) {
      setError(res.error ?? 'Failed to onboard restaurant');
      return;
    }
    setModalOpen(false);
    setName('');
    setSlug('');
    setPhone('');
    setEmail('');
    setAddress('');
    setOwnerName('');
    setOwnerEmail('');
    setOwnerPhone('');
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Platform Super Admin
          </h1>
          <p className="text-sm text-slate-600">
            Onboard additional restaurants with 15 default tables and initial
            owner accounts on the shared platform.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
        >
          <Plus className="h-4 w-4" /> Onboard Restaurant
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Tenants"
          value={String(db.restaurants.length)}
          icon={<Building2 className="h-4 w-4" />}
        />
        <StatCard label="Active Tenants" value={String(activeCount)} />
        <StatCard label="Suspended Tenants" value={String(suspendedCount)} />
      </div>

      <div className="space-y-3 md:hidden">
        {db.restaurants.map((rest) => {
          const tableCount = db.tables.filter(
            (t) => t.restaurantId === rest.id,
          ).length;
          return (
            <div
              key={rest.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 shrink-0 rounded"
                    style={{ backgroundColor: rest.brandColor }}
                  />
                  <div>
                    <p className="font-semibold text-slate-900">{rest.name}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {rest.slug} • {tableCount} tables
                    </p>
                  </div>
                </div>
                <Badge tone={rest.status === 'ACTIVE' ? 'emerald' : 'rose'}>
                  {rest.status}
                </Badge>
              </div>
              <div className="mt-3 flex gap-2 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    switchRestaurant(rest.id);
                    router.push('/tables');
                  }}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Open POS
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleRestaurantStatus(
                      rest.id,
                      rest.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                    )
                  }
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {rest.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Restaurant</th>
                <th className="px-4 py-3 font-semibold">Slug</th>
                <th className="px-4 py-3 font-semibold">Tables</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.restaurants.map((rest) => {
                const tableCount = db.tables.filter(
                  (t) => t.restaurantId === rest.id,
                ).length;
                return (
                  <tr key={rest.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-4 w-4 rounded"
                          style={{ backgroundColor: rest.brandColor }}
                        />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {rest.name}
                          </p>
                          {rest.address && (
                            <p className="text-xs text-slate-500">
                              {rest.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {rest.slug}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{tableCount}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={rest.status === 'ACTIVE' ? 'emerald' : 'rose'}
                      >
                        {rest.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            switchRestaurant(rest.id);
                            router.push('/tables');
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Open POS
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleRestaurantStatus(
                              rest.id,
                              rest.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            )
                          }
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {rest.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Onboard New Restaurant Tenant"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateTenant} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Restaurant Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, ''),
                    );
                  }
                }}
                placeholder="e.g. Royal Curry House"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Unique Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="royal-curry-house"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Restaurant Phone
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
                Brand Colour
              </label>
              <input
                type="color"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-300 p-0.5"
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

          <div className="border-t border-slate-200 pt-3">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Initial Owner Account
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Owner Full Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@restaurant.in"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="Owner Mobile (optional)"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Create Tenant (15 Tables)
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

export default function PlatformAdminPage() {
  return (
    <AppShell>
      <PlatformAdminContent />
    </AppShell>
  );
}
