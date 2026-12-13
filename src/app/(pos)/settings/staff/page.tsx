'use client';

import { UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { usePosStore } from '@/lib/store';
import type { MembershipStatus, RestaurantRole } from '@/lib/types';

const roleDescriptions: Array<{ role: RestaurantRole; permissions: string }> = [
  {
    role: 'OWNER',
    permissions: 'Full restaurant access: profile, staff, tables, menu, taxes, billing, voids, reports.',
  },
  {
    role: 'ADMIN',
    permissions: 'Manage staff, tables, menu, tax settings, invoices, and daily reports.',
  },
  {
    role: 'CASHIER',
    permissions: 'View orders, apply allowed discounts, generate invoices, record payments, reprint & void invoices.',
  },
  {
    role: 'WAITER',
    permissions: 'View tables, open orders, add/update items, send orders to kitchen. Cannot edit billing settings.',
  },
  {
    role: 'KITCHEN',
    permissions: 'View incoming order tickets and update preparation status (Queued / Preparing / Ready).',
  },
];

export default function StaffSettingsPage() {
  const {
    activeRole,
    tenantMemberships,
    inviteStaffMember,
    updateMembership,
  } = usePosStore();

  const canManageStaff = activeRole === 'OWNER' || activeRole === 'ADMIN';

  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<RestaurantRole>('WAITER');
  const [inviteError, setInviteError] = useState<string | null>(null);

  if (!canManageStaff) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Only Restaurant Owner or Admin accounts can invite staff or manage
          roles.
        </p>
      </section>
    );
  }

  function handleInvite(e: FormEvent) {
    e.preventDefault();
    setInviteError(null);
    const res = inviteStaffMember({ name, email, phone, role });
    if (!res.ok) {
      setInviteError(res.error ?? 'Could not add staff member');
      return;
    }
    setInviteOpen(false);
    setName('');
    setEmail('');
    setPhone('');
    setRole('WAITER');
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Settings</h1>
          <p className="text-sm text-slate-600">
            Invite staff members, assign restaurant roles, and activate or
            deactivate access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setInviteError(null);
            setInviteOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
        >
          <UserPlus className="h-4 w-4" /> Invite Staff
        </button>
      </div>

      <div className="space-y-3 md:hidden">
        {tenantMemberships.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{m.user.name}</p>
                <p className="text-xs text-slate-500">{m.user.email}</p>
                {m.user.phone && (
                  <p className="text-xs text-slate-500">{m.user.phone}</p>
                )}
              </div>
              <Badge tone={m.status === 'ACTIVE' ? 'emerald' : 'slate'}>
                {m.status}
              </Badge>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <select
                aria-label={`Mobile role for ${m.user.name}`}
                value={m.role}
                onChange={(e) =>
                  updateMembership(m.id, {
                    role: e.target.value as RestaurantRole,
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="OWNER">OWNER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="CASHIER">CASHIER</option>
                <option value="WAITER">WAITER</option>
                <option value="KITCHEN">KITCHEN</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const nextStatus: MembershipStatus =
                    m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
                  updateMembership(m.id, { status: nextStatus });
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                {m.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff Member</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenantMemberships.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {m.user.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{m.user.email}</div>
                    {m.user.phone && <div>{m.user.phone}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${m.user.name}`}
                      value={m.role}
                      onChange={(e) =>
                        updateMembership(m.id, {
                          role: e.target.value as RestaurantRole,
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <option value="OWNER">OWNER</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="CASHIER">CASHIER</option>
                      <option value="WAITER">WAITER</option>
                      <option value="KITCHEN">KITCHEN</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={m.status === 'ACTIVE' ? 'emerald' : 'slate'}
                    >
                      {m.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus: MembershipStatus =
                          m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
                        updateMembership(m.id, { status: nextStatus });
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {m.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Role Permissions Reference
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {roleDescriptions.map((r) => (
            <div
              key={r.role}
              className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
            >
              <p className="font-bold text-slate-900">{r.role}</p>
              <p className="mt-1 text-slate-600">{r.permissions}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={inviteOpen}
        title="Invite Staff Member"
        onClose={() => setInviteOpen(false)}
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Suresh Verma"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@restaurant.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Mobile (Optional)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Assign Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RestaurantRole)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="WAITER">Waiter</option>
              <option value="CASHIER">Cashier</option>
              <option value="KITCHEN">Kitchen</option>
              <option value="ADMIN">Admin</option>
              <option value="OWNER">Owner</option>
            </select>
          </div>
          {inviteError && (
            <p className="text-xs font-medium text-rose-600">{inviteError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Add Staff
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
