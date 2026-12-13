'use client';

import {
  ArrowRightLeft,
  Clock,
  GitMerge,
  Plus,
  Settings2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import {
  formatCurrency,
  formatElapsedMinutes,
  formatLiveOccupiedDuration,
  getElapsedMinutesCount,
} from '@/lib/calculations';
import { usePosStore } from '@/lib/store';
import type { RestaurantTable, TableStatus, WaitingCustomer } from '@/lib/types';

export default function TablesPage() {
  const router = useRouter();
  const {
    nowMs,
    activeRole,
    activeSettings,
    tenantTables,
    tenantOrders,
    tenantWaitingList,
    openOrGetTableOrder,
    saveTable,
    updateTableStatus,
    transferOrderToTable,
    mergeTableOrders,
    addWaitingCustomer,
    seatWaitingCustomer,
    updateWaitingStatus,
  } = usePosStore();

  const currency = activeSettings?.currency ?? 'INR';
  const canManageTables = activeRole === 'OWNER' || activeRole === 'ADMIN';

  const [statusFilter, setStatusFilter] = useState<'ALL' | TableStatus>('ALL');
  const [transferSource, setTransferSource] = useState<RestaurantTable | null>(
    null,
  );
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  const [mergeSource, setMergeSource] = useState<RestaurantTable | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeReason, setMergeReason] = useState('');
  const [mergeError, setMergeError] = useState<string | null>(null);

  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [tableName, setTableName] = useState('');
  const [tableCapacity, setTableCapacity] = useState(4);
  const [tableActive, setTableActive] = useState(true);
  const [tableFormError, setTableFormError] = useState<string | null>(null);

  // Waiting list state
  const [waitModalOpen, setWaitModalOpen] = useState(false);
  const [waitName, setWaitName] = useState('');
  const [waitPhone, setWaitPhone] = useState('');
  const [waitPartySize, setWaitPartySize] = useState(2);
  const [waitNotes, setWaitNotes] = useState('');
  const [waitError, setWaitError] = useState<string | null>(null);

  const [seatGuest, setSeatGuest] = useState<WaitingCustomer | null>(null);
  const [seatTableId, setSeatTableId] = useState('');
  const [seatError, setSeatError] = useState<string | null>(null);

  const waitingCustomers = tenantWaitingList.filter(
    (w) => w.status === 'WAITING',
  );
  const allAvailableTables = tenantTables.filter(
    (t) =>
      t.isActive &&
      t.status === 'AVAILABLE' &&
      !tenantOrders.some(
        (o) =>
          o.tableId === t.id && (o.status === 'OPEN' || o.status === 'SENT'),
      ),
  );

  const filteredTables = tenantTables.filter((t) => {
    if (!t.isActive && !canManageTables) return false;
    if (statusFilter === 'ALL') return true;
    return t.status === statusFilter;
  });

  const availableTargets = tenantTables.filter(
    (t) =>
      t.isActive &&
      t.status === 'AVAILABLE' &&
      t.id !== transferSource?.id &&
      !tenantOrders.some(
        (o) =>
          o.tableId === t.id && (o.status === 'OPEN' || o.status === 'SENT'),
      ),
  );

  const occupiedMergeTargets = tenantTables.filter(
    (t) =>
      t.isActive &&
      t.id !== mergeSource?.id &&
      tenantOrders.some(
        (o) =>
          o.tableId === t.id && (o.status === 'OPEN' || o.status === 'SENT'),
      ),
  );

  function handleMerge(e: FormEvent) {
    e.preventDefault();
    if (!mergeSource || !mergeTargetId) {
      setMergeError('Select another occupied table to merge into.');
      return;
    }
    const res = mergeTableOrders(mergeSource.id, mergeTargetId, mergeReason);
    if (!res.ok) {
      setMergeError(res.error ?? 'Merge failed');
      return;
    }
    setMergeSource(null);
    setMergeTargetId('');
    setMergeReason('');
    setMergeError(null);
  }

  function openTableEditor(table?: RestaurantTable) {
    setTableFormError(null);
    if (table) {
      setEditingTable(table);
      setTableNumber(table.tableNumber);
      setTableName(table.name ?? '');
      setTableCapacity(table.capacity);
      setTableActive(table.isActive);
    } else {
      setEditingTable(null);
      setTableNumber(`T${String(tenantTables.length + 1).padStart(2, '0')}`);
      setTableName('');
      setTableCapacity(4);
      setTableActive(true);
    }
    setTableModalOpen(true);
  }

  function handleSaveTable(e: FormEvent) {
    e.preventDefault();
    const res = saveTable({
      id: editingTable?.id,
      tableNumber,
      name: tableName,
      capacity: tableCapacity,
      isActive: tableActive,
    });
    if (!res.ok) {
      setTableFormError(res.error ?? 'Could not save table');
      return;
    }
    setTableModalOpen(false);
  }

  function handleTransfer(e: FormEvent) {
    e.preventDefault();
    if (!transferSource || !transferTargetId) {
      setTransferError('Select a target table.');
      return;
    }
    const res = transferOrderToTable(
      transferSource.id,
      transferTargetId,
      transferReason,
    );
    if (!res.ok) {
      setTransferError(res.error ?? 'Transfer failed');
      return;
    }
    setTransferSource(null);
    setTransferTargetId('');
    setTransferReason('');
    setTransferError(null);
  }

  function handleAddWaitingCustomer(e: FormEvent) {
    e.preventDefault();
    setWaitError(null);
    const res = addWaitingCustomer({
      customerName: waitName,
      customerPhone: waitPhone,
      partySize: waitPartySize,
      notes: waitNotes,
    });
    if (!res.ok) {
      setWaitError(res.error ?? 'Could not add waiting customer');
      return;
    }
    setWaitModalOpen(false);
    setWaitName('');
    setWaitPhone('');
    setWaitPartySize(2);
    setWaitNotes('');
  }

  function handleSeatCustomer(e: FormEvent) {
    e.preventDefault();
    if (!seatGuest || !seatTableId) {
      setSeatError('Select an available table.');
      return;
    }
    const res = seatWaitingCustomer(seatGuest.id, seatTableId, true);
    if (!res.ok) {
      setSeatError(res.error ?? 'Could not seat customer');
      return;
    }
    const targetId = seatTableId;
    setSeatGuest(null);
    setSeatTableId('');
    setSeatError(null);
    router.push(`/orders/${targetId}`);
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tables &amp; Waitlist
          </h1>
          <p className="text-sm text-slate-600">
            Live occupied table timers, order management, table transfer/merge,
            and waiting customer queue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setWaitError(null);
              setWaitModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-300/80 bg-blue-50/85 px-3.5 py-2 text-xs font-semibold text-blue-700 backdrop-blur-md hover:bg-blue-100/80 sm:text-sm"
          >
            <UserPlus className="h-4 w-4 text-blue-600" />
            Waitlist ({waitingCustomers.length})
          </button>

          {canManageTables && (
            <button
              type="button"
              onClick={() => openTableEditor()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-rose-700/20 hover:from-rose-700 hover:to-red-800 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              Add Table
            </button>
          )}
        </div>
      </div>

      {/* Waiting Customers Queue */}
      <div className="glass-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Waiting Customers Queue
            </h2>
            <Badge tone={waitingCustomers.length > 0 ? 'amber' : 'slate'}>
              {waitingCustomers.length} Waiting
            </Badge>
          </div>
          <span className="text-xs text-slate-500">
            {allAvailableTables.length} table(s) currently available
          </span>
        </div>

        {waitingCustomers.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No customers currently waiting.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {waitingCustomers.map((guest) => (
              <div
                key={guest.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {guest.customerName}
                    </span>
                    <Badge tone="sky">{guest.partySize} pax</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 text-slate-600">
                    {guest.customerPhone && <span>{guest.customerPhone}</span>}
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <Clock className="h-3 w-3" />
                      Waiting {formatElapsedMinutes(guest.addedAt, nowMs)}
                    </span>
                  </div>
                  {guest.notes && (
                    <p className="mt-1 text-slate-500">{guest.notes}</p>
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSeatGuest(guest);
                      const fitting =
                        allAvailableTables.find(
                          (t) => t.capacity >= guest.partySize,
                        ) ?? allAvailableTables[0];
                      setSeatTableId(fitting?.id ?? '');
                      setSeatError(null);
                    }}
                    className="flex-1 rounded-md bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-800"
                  >
                    Seat at Table
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWaitingStatus(guest.id, 'CANCELLED')}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-rose-200/70 bg-white/65 p-1.5 backdrop-blur-md sm:inline-flex sm:flex-wrap sm:overflow-visible">
        {(['ALL', 'AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING'] as const).map(
          (status) => {
            const count =
              status === 'ALL'
                ? tenantTables.filter((t) => t.isActive || canManageTables)
                    .length
                : tenantTables.filter(
                    (t) =>
                      (t.isActive || canManageTables) && t.status === status,
                  ).length;

            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-sm shadow-rose-600/20'
                    : 'text-slate-600 hover:bg-rose-50 hover:text-rose-900'
                }`}
              >
                {status} ({count})
              </button>
            );
          },
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
        {filteredTables.map((table) => {
          const activeOrder = tenantOrders.find(
            (o) =>
              o.tableId === table.id &&
              (o.status === 'OPEN' || o.status === 'SENT'),
          );

          const statusTone =
            table.status === 'OCCUPIED'
              ? 'amber'
              : table.status === 'AVAILABLE'
                ? 'emerald'
                : table.status === 'RESERVED'
                  ? 'violet'
                  : 'sky';

          return (
            <div
              key={table.id}
              className={`flex flex-col justify-between rounded-2xl border p-3 shadow-sm shadow-rose-950/5 backdrop-blur-xl transition sm:p-4 ${
                !table.isActive
                  ? 'border-slate-200 bg-white/50 opacity-55'
                  : table.status === 'OCCUPIED'
                    ? 'border-amber-300/90 bg-amber-50/75'
                    : 'border-rose-200/75 bg-white/80 hover:border-emerald-400'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {table.tableNumber}
                    </h2>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <Users className="h-3 w-3" /> {table.capacity} seats
                    </p>
                  </div>
                  <Badge tone={statusTone}>{table.status}</Badge>
                </div>

                {activeOrder ? (
                  <div
                    className={`mt-3 rounded-lg p-2.5 text-xs ${
                      getElapsedMinutesCount(activeOrder.openedAt, nowMs) >= 45
                        ? 'bg-rose-50/90 border border-rose-200'
                        : 'bg-amber-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{activeOrder.orderNumber}</span>
                      <span>
                        {formatCurrency(activeOrder.grandTotal, currency)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-slate-600">
                        {activeOrder.items.length} item(s)
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-bold ${
                          getElapsedMinutesCount(activeOrder.openedAt, nowMs) >=
                          45
                            ? 'text-rose-700'
                            : 'text-amber-800'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {formatLiveOccupiedDuration(activeOrder.openedAt, nowMs)}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Occupied since{' '}
                      {new Date(activeOrder.openedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-400">
                    {table.isActive ? 'Ready for guests' : 'Deactivated'}
                  </p>
                )}
              </div>

              <div className="mt-3 space-y-2 border-t border-rose-100/80 pt-3">
                {table.isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeOrder) {
                        openOrGetTableOrder(table.id);
                      }
                      router.push(`/orders/${table.id}`);
                    }}
                    className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:from-rose-700 hover:to-red-800"
                  >
                    {activeOrder ? 'Open Order' : 'Start Order'}
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  {activeOrder ? (
                    <>
                      <button
                        type="button"
                        title="Transfer order to another table"
                        onClick={() => {
                          setTransferSource(table);
                          setTransferTargetId(availableTargets[0]?.id ?? '');
                          setTransferReason('');
                          setTransferError(null);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200/80 bg-white/80 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-rose-50"
                      >
                        <ArrowRightLeft className="h-3 w-3" />
                        <span>Move</span>
                      </button>
                      <button
                        type="button"
                        title="Merge order into another occupied table"
                        onClick={() => {
                          setMergeSource(table);
                          const firstTarget = tenantTables.find(
                            (ot) =>
                              ot.isActive &&
                              ot.id !== table.id &&
                              tenantOrders.some(
                                (o) =>
                                  o.tableId === ot.id &&
                                  (o.status === 'OPEN' || o.status === 'SENT'),
                              ),
                          );
                          setMergeTargetId(firstTarget?.id ?? '');
                          setMergeReason('');
                          setMergeError(null);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200/80 bg-white/80 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-rose-50"
                      >
                        <GitMerge className="h-3 w-3" />
                        <span>Merge</span>
                      </button>
                    </>
                  ) : table.isActive ? (
                    <select
                      aria-label={`Change ${table.tableNumber} status`}
                      value={table.status}
                      onChange={(e) =>
                        updateTableStatus(table.id, e.target.value as TableStatus)
                      }
                      className="flex-1 rounded-lg border border-rose-200/80 bg-white/80 px-2 py-1.5 text-[11px] font-medium text-slate-700"
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="RESERVED">Reserved</option>
                      <option value="CLEANING">Cleaning</option>
                    </select>
                  ) : null}

                  {canManageTables && (
                    <button
                      type="button"
                      title="Edit table"
                      onClick={() => openTableEditor(table)}
                      className="rounded-lg border border-rose-200/80 bg-white/80 p-1.5 text-slate-600 hover:bg-rose-50"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={waitModalOpen}
        title="Add Waiting Customer"
        onClose={() => setWaitModalOpen(false)}
      >
        <form onSubmit={handleAddWaitingCustomer} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={waitName}
                onChange={(e) => setWaitName(e.target.value)}
                placeholder="e.g. Karan Patel"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Party Size (Guests)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={waitPartySize}
                onChange={(e) => setWaitPartySize(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Mobile Number (Optional)
            </label>
            <input
              type="text"
              value={waitPhone}
              onChange={(e) => setWaitPhone(e.target.value)}
              placeholder="9876543210"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={waitNotes}
              onChange={(e) => setWaitNotes(e.target.value)}
              placeholder="e.g. AC seating / high chair"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {waitError && (
            <p className="text-xs font-medium text-rose-600">{waitError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setWaitModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Add to Waitlist
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(seatGuest)}
        title={`Seat ${seatGuest?.customerName ?? ''} (${seatGuest?.partySize ?? 0} pax)`}
        onClose={() => setSeatGuest(null)}
      >
        <form onSubmit={handleSeatCustomer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Select Available Table
            </label>
            <select
              value={seatTableId}
              onChange={(e) => setSeatTableId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {allAvailableTables.length === 0 ? (
                <option value="">No available tables right now</option>
              ) : (
                allAvailableTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.capacity} seats)
                  </option>
                ))
              )}
            </select>
          </div>
          {seatError && (
            <p className="text-xs font-medium text-rose-600">{seatError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSeatGuest(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Seat &amp; Open Order
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(transferSource)}
        title={`Transfer Order from ${transferSource?.tableNumber ?? ''}`}
        onClose={() => setTransferSource(null)}
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Destination Table
            </label>
            <select
              value={transferTargetId}
              onChange={(e) => setTransferTargetId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {availableTargets.length === 0 ? (
                <option value="">No available tables</option>
              ) : (
                availableTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.capacity} seats)
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Audit Reason
            </label>
            <input
              type="text"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="e.g. Guest requested bigger table"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {transferError && (
            <p className="text-xs font-medium text-rose-600">{transferError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTransferSource(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Confirm Transfer
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(mergeSource)}
        title={`Merge ${mergeSource?.tableNumber ?? ''} into Another Table`}
        onClose={() => setMergeSource(null)}
      >
        <form onSubmit={handleMerge} className="space-y-4">
          <p className="text-xs text-slate-600">
            Combines all items from {mergeSource?.tableNumber} into the target
            occupied table, frees {mergeSource?.tableNumber}, and writes an
            audit log entry.
          </p>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Target Occupied Table
            </label>
            <select
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {occupiedMergeTargets.length === 0 ? (
                <option value="">No other occupied tables</option>
              ) : (
                occupiedMergeTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.capacity} seats)
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Audit Reason
            </label>
            <input
              type="text"
              value={mergeReason}
              onChange={(e) => setMergeReason(e.target.value)}
              placeholder="e.g. Guests joined into one party"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {mergeError && (
            <p className="text-xs font-medium text-rose-600">{mergeError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMergeSource(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Confirm Merge
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={tableModalOpen}
        title={editingTable ? `Edit ${editingTable.tableNumber}` : 'Add Table'}
        onClose={() => setTableModalOpen(false)}
      >
        <form onSubmit={handleSaveTable} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Table Number
              </label>
              <input
                type="text"
                required
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="T16"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Capacity (Seats)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={tableCapacity}
                onChange={(e) => setTableCapacity(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Display Name (Optional)
            </label>
            <input
              type="text"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              placeholder="Window Booth"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={tableActive}
              onChange={(e) => setTableActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Table is active
          </label>
          {tableFormError && (
            <p className="text-xs font-medium text-rose-600">{tableFormError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTableModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Save Table
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
