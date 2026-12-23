'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { calculateOrderTotals, round2, taxRateFromClassification } from './calculations';
import { createInitialSeedState, type PosDatabaseState } from './seed-data';
import type {
  Category,
  Invoice,
  KitchenStatus,
  MembershipStatus,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Restaurant,
  RestaurantMembership,
  RestaurantRole,
  RestaurantSetting,
  RestaurantStatus,
  RestaurantTable,
  TableStatus,
  TaxClassification,
  User,
  WaitingCustomer,
  WaitlistStatus,
} from './types';

const STORAGE_KEY = 'arkabyte_tablepar_pos_v1';

interface SessionState {
  currentUserId: string | null;
  activeRestaurantId: string | null;
}

interface StoredSnapshot {
  db: PosDatabaseState;
  session: SessionState;
  nowMs: number;
}

const DEFAULT_SNAPSHOT: StoredSnapshot = {
  db: createInitialSeedState(),
  session: {
    currentUserId: 'user-owner',
    activeRestaurantId: 'rest-demo-bistro',
  },
  nowMs: Date.parse('2026-12-13T07:30:00.000Z'),
};

let memorySnapshot: StoredSnapshot = DEFAULT_SNAPSHOT;
let storageLoaded = false;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function setDb(
  updater: PosDatabaseState | ((prev: PosDatabaseState) => PosDatabaseState),
) {
  const nextDb =
    typeof updater === 'function' ? updater(memorySnapshot.db) : updater;
  memorySnapshot = { ...memorySnapshot, db: nextDb };
  emitChange();
}

function setSession(
  updater: SessionState | ((prev: SessionState) => SessionState),
) {
  const nextSession =
    typeof updater === 'function'
      ? updater(memorySnapshot.session)
      : updater;
  memorySnapshot = { ...memorySnapshot, session: nextSession };
  emitChange();
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  if (!storageLoaded && typeof window !== 'undefined') {
    storageLoaded = true;
    queueMicrotask(() => {
      let nextDb = memorySnapshot.db;
      let nextSession = memorySnapshot.session;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredSnapshot>;
          if (parsed.db && Array.isArray(parsed.db.restaurants)) {
            nextDb = {
              ...DEFAULT_SNAPSHOT.db,
              ...parsed.db,
              waitingCustomers:
                parsed.db.waitingCustomers ??
                DEFAULT_SNAPSHOT.db.waitingCustomers,
            };
            nextSession = parsed.session ?? memorySnapshot.session;
          }
        }
      } catch {
        // Keep default seed state
      }
      memorySnapshot = {
        db: nextDb,
        session: nextSession,
        nowMs: Date.now(),
      };
      emitChange();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): StoredSnapshot {
  return memorySnapshot;
}

function getServerSnapshot(): StoredSnapshot {
  return DEFAULT_SNAPSHOT;
}

interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

interface PosContextValue {
  hydrated: boolean;
  nowMs: number;
  db: PosDatabaseState;
  currentUser: User | null;
  activeRestaurant: Restaurant | null;
  activeMembership: RestaurantMembership | null;
  activeRole: RestaurantRole | null;
  activeSettings: RestaurantSetting | null;
  userRestaurants: Restaurant[];

  // Tenant-scoped collections for activeRestaurant
  tenantTables: RestaurantTable[];
  tenantCategories: Category[];
  tenantProducts: Product[];
  tenantOrders: Order[];
  tenantInvoices: Invoice[];
  tenantPayments: PosDatabaseState['payments'];
  tenantMemberships: Array<RestaurantMembership & { user: User }>;
  tenantAuditLogs: PosDatabaseState['auditLogs'];
  tenantWaitingList: WaitingCustomer[];

  // Waiting Customers / Queue
  addWaitingCustomer: (input: {
    customerName: string;
    customerPhone?: string;
    partySize: number;
    notes?: string;
  }) => ActionResult;
  seatWaitingCustomer: (
    waitId: string,
    tableId: string,
    openOrder?: boolean,
  ) => ActionResult;
  updateWaitingStatus: (waitId: string, status: WaitlistStatus) => void;

  // Auth & Tenant switching
  loginWithIdentifier: (identifier: string) => ActionResult;
  loginAsDemoUser: (userId: string, restaurantId?: string) => void;
  logout: () => void;
  switchRestaurant: (restaurantId: string) => ActionResult;
  resetDemoData: () => void;

  // Platform Admin
  createRestaurantTenant: (input: {
    name: string;
    slug: string;
    phone?: string;
    email?: string;
    address?: string;
    gstin?: string;
    brandColor: string;
    ownerName: string;
    ownerEmail: string;
    ownerPhone?: string;
  }) => ActionResult;
  toggleRestaurantStatus: (restaurantId: string, status: RestaurantStatus) => void;

  // Tables
  saveTable: (input: {
    id?: string;
    tableNumber: string;
    name?: string;
    capacity: number;
    status?: TableStatus;
    isActive?: boolean;
  }) => ActionResult;
  updateTableStatus: (tableId: string, status: TableStatus) => void;
  transferOrderToTable: (
    fromTableId: string,
    toTableId: string,
    reason: string,
  ) => ActionResult;
  mergeTableOrders: (
    sourceTableId: string,
    targetTableId: string,
    reason: string,
  ) => ActionResult;

  // Menu
  saveCategory: (input: {
    id?: string;
    name: string;
    isActive?: boolean;
  }) => ActionResult;
  saveProduct: (input: {
    id?: string;
    categoryId: string;
    name: string;
    description?: string;
    price: number;
    taxType: TaxClassification;
    customTaxRate?: number;
    isAvailable: boolean;
    isActive?: boolean;
  }) => ActionResult;
  toggleProductAvailability: (productId: string) => void;

  // Orders & Kitchen
  openOrGetTableOrder: (tableId: string) => Order | null;
  addItemToOrder: (orderId: string, productId: string) => void;
  updateOrderItemQty: (orderId: string, itemId: string, delta: number) => void;
  updateOrderItemNotes: (orderId: string, itemId: string, notes: string) => void;
  updateOrderDetails: (
    orderId: string,
    patch: { notes?: string; discountAmount?: number },
  ) => void;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    reason?: string,
  ) => void;
  updateKitchenStatus: (orderId: string, kitchenStatus: KitchenStatus) => void;

  // QR Self-Ordering & Express Quick Bill
  submitCustomerQrOrder: (input: {
    restaurantId: string;
    tableNumber: string;
    items: { productId: string; quantity: number; notes?: string }[];
    customerName?: string;
    customerPhone?: string;
    orderNotes?: string;
  }) => ActionResult;
  generateCustomerQrInvoice: (input: {
    restaurantId: string;
    orderId: string;
    customerName?: string;
    customerPhone?: string;
  }) => ActionResult;
  recordCustomerQrPayment: (input: {
    restaurantId: string;
    invoiceId: string;
    method: PaymentMethod;
    amount: number;
    reference?: string;
  }) => ActionResult;
  checkoutExpressOrder: (input: {
    items: { productId: string; quantity: number }[];
    method: PaymentMethod;
    orderType: 'COUNTER' | 'PARCEL';
    discountAmount?: number;
    customerName?: string;
    customerPhone?: string;
    reference?: string;
  }) => ActionResult & { tokenNumber?: string };

  // Invoices & Payments
  generateInvoiceFromOrder: (
    orderId: string,
    customer?: { name?: string; phone?: string },
  ) => ActionResult;
  updateInvoiceCustomer: (
    invoiceId: string,
    customerName?: string,
    customerPhone?: string,
  ) => void;
  recordPayment: (input: {
    invoiceId: string;
    method: PaymentMethod;
    amount: number;
    reference?: string;
  }) => ActionResult;
  incrementReprintCount: (invoiceId: string) => void;
  voidInvoice: (invoiceId: string, reason: string) => ActionResult;

  // Staff & Settings
  inviteStaffMember: (input: {
    name: string;
    email: string;
    phone?: string;
    role: RestaurantRole;
  }) => ActionResult;
  updateMembership: (
    membershipId: string,
    patch: { role?: RestaurantRole; status?: MembershipStatus },
  ) => void;
  updateRestaurantProfileAndSettings: (input: {
    restaurant: Partial<
      Pick<
        Restaurant,
        | 'name'
        | 'phone'
        | 'email'
        | 'address'
        | 'gstin'
        | 'fssaiNo'
        | 'upiId'
        | 'invoiceFooterNote'
        | 'logoUrl'
        | 'brandColor'
      >
    >;
    settings: Partial<
      Pick<
        RestaurantSetting,
        | 'currency'
        | 'timezone'
        | 'invoicePrefix'
        | 'taxMode'
        | 'defaultTaxRate'
        | 'enableRounding'
      >
    >;
  }) => void;
}

const PosStoreContext = createContext<PosContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function recalculateOrder(
  order: Order,
  settingsForTenant: RestaurantSetting | null,
): Order {
  const totals = calculateOrderTotals({
    items: order.items,
    discountAmount: order.discountAmount,
    taxMode: settingsForTenant?.taxMode ?? 'EXCLUSIVE',
    enableRounding: settingsForTenant?.enableRounding ?? true,
  });
  return {
    ...order,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    taxAmount: totals.taxAmount,
    grandTotal: totals.grandTotal,
  };
}

export function PosStoreProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );
  const { db, session, nowMs } = snapshot;
  const [hydrated] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      memorySnapshot = { ...memorySnapshot, nowMs: Date.now() };
      emitChange();
    }, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ db, session }));
    } catch {
      // Ignore storage quota issues
    }
  }, [db, session]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === session.currentUserId) ?? null,
    [db.users, session.currentUserId],
  );

  const userRestaurants = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.isPlatformAdmin) return db.restaurants;
    const memberRestaurantIds = new Set(
      db.memberships
        .filter((m) => m.userId === currentUser.id && m.status === 'ACTIVE')
        .map((m) => m.restaurantId),
    );
    return db.restaurants.filter((r) => memberRestaurantIds.has(r.id));
  }, [currentUser, db.memberships, db.restaurants]);

  const activeRestaurant = useMemo(() => {
    if (!session.activeRestaurantId) return null;
    const found = db.restaurants.find((r) => r.id === session.activeRestaurantId);
    if (!found) return null;
    if (currentUser?.isPlatformAdmin) return found;
    const hasAccess = db.memberships.some(
      (m) =>
        m.restaurantId === found.id &&
        m.userId === currentUser?.id &&
        m.status === 'ACTIVE',
    );
    return hasAccess ? found : null;
  }, [currentUser, db.memberships, db.restaurants, session.activeRestaurantId]);

  const activeMembership = useMemo(() => {
    if (!currentUser || !activeRestaurant) return null;
    return (
      db.memberships.find(
        (m) =>
          m.restaurantId === activeRestaurant.id &&
          m.userId === currentUser.id &&
          m.status === 'ACTIVE',
      ) ?? null
    );
  }, [activeRestaurant, currentUser, db.memberships]);

  const activeRole: RestaurantRole | null = useMemo(() => {
    if (activeMembership) return activeMembership.role;
    if (currentUser?.isPlatformAdmin) return 'OWNER';
    return null;
  }, [activeMembership, currentUser]);

  const activeSettings = useMemo(() => {
    if (!activeRestaurant) return null;
    return (
      db.settings.find((s) => s.restaurantId === activeRestaurant.id) ?? null
    );
  }, [activeRestaurant, db.settings]);

  const tenantId = activeRestaurant?.id ?? null;

  const tenantTables = useMemo(
    () =>
      tenantId
        ? db.tables
            .filter((t) => t.restaurantId === tenantId)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [db.tables, tenantId],
  );

  const tenantCategories = useMemo(
    () =>
      tenantId
        ? db.categories
            .filter((c) => c.restaurantId === tenantId)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [db.categories, tenantId],
  );

  const tenantProducts = useMemo(
    () => (tenantId ? db.products.filter((p) => p.restaurantId === tenantId) : []),
    [db.products, tenantId],
  );

  const tenantOrders = useMemo(
    () => (tenantId ? db.orders.filter((o) => o.restaurantId === tenantId) : []),
    [db.orders, tenantId],
  );

  const tenantInvoices = useMemo(
    () =>
      tenantId
        ? db.invoices
            .filter((i) => i.restaurantId === tenantId)
            .sort(
              (a, b) =>
                new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime(),
            )
        : [],
    [db.invoices, tenantId],
  );

  const tenantPayments = useMemo(
    () => (tenantId ? db.payments.filter((p) => p.restaurantId === tenantId) : []),
    [db.payments, tenantId],
  );

  const tenantMemberships = useMemo(() => {
    if (!tenantId) return [];
    return db.memberships
      .filter((m) => m.restaurantId === tenantId)
      .map((m) => ({
        ...m,
        user: db.users.find((u) => u.id === m.userId) ?? {
          id: m.userId,
          name: 'Unknown Staff',
          email: '',
          isPlatformAdmin: false,
          isActive: false,
        },
      }));
  }, [db.memberships, db.users, tenantId]);

  const tenantAuditLogs = useMemo(
    () =>
      tenantId
        ? db.auditLogs
            .filter((l) => l.restaurantId === tenantId)
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
        : [],
    [db.auditLogs, tenantId],
  );

  const tenantWaitingList = useMemo(
    () =>
      tenantId
        ? (db.waitingCustomers ?? [])
            .filter((w) => w.restaurantId === tenantId)
            .sort(
              (a, b) =>
                new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime(),
            )
        : [],
    [db.waitingCustomers, tenantId],
  );

  const addWaitingCustomer = useCallback(
    (input: {
      customerName: string;
      customerPhone?: string;
      partySize: number;
      notes?: string;
    }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      if (!input.customerName.trim()) {
        return { ok: false, error: 'Customer name is required.' };
      }
      const newEntry: WaitingCustomer = {
        id: makeId('wait'),
        restaurantId: tenantId,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone?.trim() || undefined,
        partySize: Math.max(1, input.partySize || 2),
        notes: input.notes?.trim() || undefined,
        status: 'WAITING',
        addedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        waitingCustomers: [...(prev.waitingCustomers ?? []), newEntry],
      }));
      return { ok: true, id: newEntry.id };
    },
    [tenantId],
  );

  const seatWaitingCustomer = useCallback(
    (waitId: string, tableId: string, openOrder = true): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const entry = (db.waitingCustomers ?? []).find(
        (w) => w.id === waitId && w.restaurantId === tenantId,
      );
      if (!entry) return { ok: false, error: 'Waitlist entry not found.' };
      const table = db.tables.find(
        (t) => t.id === tableId && t.restaurantId === tenantId && t.isActive,
      );
      if (!table) return { ok: false, error: 'Selected table not found.' };
      const alreadyBusy = db.orders.some(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === tableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      if (alreadyBusy) {
        return { ok: false, error: `${table.tableNumber} is already occupied.` };
      }

      const nowIso = new Date().toISOString();
      const orderCount =
        db.orders.filter((o) => o.restaurantId === tenantId).length + 1001;
      const newOrder: Order | null = openOrder
        ? {
            id: makeId('ord'),
            restaurantId: tenantId,
            tableId,
            createdById: currentUser?.id ?? 'unknown',
            orderNumber: `ORD-${orderCount}`,
            status: 'OPEN',
            kitchenStatus: 'PENDING',
            subtotal: 0,
            discountAmount: 0,
            taxAmount: 0,
            grandTotal: 0,
            notes: `Guest: ${entry.customerName} (${entry.partySize} pax)`,
            openedAt: nowIso,
            items: [],
          }
        : null;

      setDb((prev) => ({
        ...prev,
        waitingCustomers: (prev.waitingCustomers ?? []).map((w) =>
          w.id === waitId
            ? {
                ...w,
                status: 'SEATED',
                seatedTableId: tableId,
                seatedAt: nowIso,
              }
            : w,
        ),
        tables: prev.tables.map((t) =>
          t.id === tableId ? { ...t, status: 'OCCUPIED' } : t,
        ),
        orders: newOrder ? [...prev.orders, newOrder] : prev.orders,
      }));
      return { ok: true, id: tableId };
    },
    [currentUser, db.orders, db.tables, db.waitingCustomers, tenantId],
  );

  const updateWaitingStatus = useCallback(
    (waitId: string, status: WaitlistStatus) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        waitingCustomers: (prev.waitingCustomers ?? []).map((w) =>
          w.id === waitId && w.restaurantId === tenantId ? { ...w, status } : w,
        ),
      }));
    },
    [tenantId],
  );

  const loginWithIdentifier = useCallback(
    (identifier: string): ActionResult => {
      const normalized = identifier.trim().toLowerCase();
      const user = db.users.find(
        (u) =>
          u.isActive &&
          (u.email.toLowerCase() === normalized ||
            u.phone?.toLowerCase() === normalized ||
            u.name.toLowerCase() === normalized),
      );
      if (!user) {
        return { ok: false, error: 'No active user matched that email/phone.' };
      }
      const membership = db.memberships.find(
        (m) => m.userId === user.id && m.status === 'ACTIVE',
      );
      setSession({
        currentUserId: user.id,
        activeRestaurantId:
          membership?.restaurantId ?? db.restaurants[0]?.id ?? null,
      });
      return { ok: true };
    },
    [db.memberships, db.restaurants, db.users],
  );

  const loginAsDemoUser = useCallback(
    (userId: string, restaurantId?: string) => {
      const membership = db.memberships.find(
        (m) => m.userId === userId && m.status === 'ACTIVE',
      );
      setSession({
        currentUserId: userId,
        activeRestaurantId:
          restaurantId ?? membership?.restaurantId ?? db.restaurants[0]?.id ?? null,
      });
    },
    [db.memberships, db.restaurants],
  );

  const logout = useCallback(() => {
    setSession({ currentUserId: null, activeRestaurantId: null });
  }, []);

  const switchRestaurant = useCallback(
    (restaurantId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not authenticated' };
      const target = db.restaurants.find((r) => r.id === restaurantId);
      if (!target) return { ok: false, error: 'Restaurant not found' };
      if (!currentUser.isPlatformAdmin) {
        const hasMembership = db.memberships.some(
          (m) =>
            m.restaurantId === restaurantId &&
            m.userId === currentUser.id &&
            m.status === 'ACTIVE',
        );
        if (!hasMembership) {
          return { ok: false, error: 'Access denied to that restaurant tenant.' };
        }
      }
      setSession((prev) => ({ ...prev, activeRestaurantId: restaurantId }));
      return { ok: true };
    },
    [currentUser, db.memberships, db.restaurants],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedState();
    setDb(fresh);
    setSession({
      currentUserId: 'user-owner',
      activeRestaurantId: 'rest-demo-bistro',
    });
  }, []);

  const createRestaurantTenant = useCallback(
    (input: {
      name: string;
      slug: string;
      phone?: string;
      email?: string;
      address?: string;
      gstin?: string;
      brandColor: string;
      ownerName: string;
      ownerEmail: string;
      ownerPhone?: string;
    }): ActionResult => {
      const cleanSlug = input.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '');

      if (!input.name.trim() || !cleanSlug) {
        return { ok: false, error: 'Restaurant name and unique slug are required.' };
      }

      if (db.restaurants.some((r) => r.slug === cleanSlug)) {
        return { ok: false, error: `Slug "${cleanSlug}" is already taken.` };
      }

      const restId = makeId('rest');
      const nowIso = new Date().toISOString();

      const existingOwner = db.users.find(
        (u) => u.email.toLowerCase() === input.ownerEmail.trim().toLowerCase(),
      );
      const ownerId = existingOwner ? existingOwner.id : makeId('user');

      const newTables: RestaurantTable[] = Array.from({ length: 15 }, (_, idx) => {
        const num = idx + 1;
        return {
          id: `${restId}-t${num}`,
          restaurantId: restId,
          tableNumber: `T${String(num).padStart(2, '0')}`,
          name: `Table ${num}`,
          capacity: 4,
          status: 'AVAILABLE',
          sortOrder: num,
          isActive: true,
        };
      });

      setDb((prev) => ({
        ...prev,
        restaurants: [
          ...prev.restaurants,
          {
            id: restId,
            name: input.name.trim(),
            slug: cleanSlug,
            phone: input.phone?.trim(),
            email: input.email?.trim(),
            address: input.address?.trim(),
            gstin: input.gstin?.trim(),
            brandColor: input.brandColor || '#0f172a',
            status: 'ACTIVE',
            createdAt: nowIso,
          },
        ],
        users: existingOwner
          ? prev.users
          : [
              ...prev.users,
              {
                id: ownerId,
                name: input.ownerName.trim() || 'Restaurant Owner',
                email: input.ownerEmail.trim(),
                phone: input.ownerPhone?.trim(),
                isPlatformAdmin: false,
                isActive: true,
              },
            ],
        memberships: [
          ...prev.memberships,
          {
            id: makeId('mem'),
            restaurantId: restId,
            userId: ownerId,
            role: 'OWNER',
            status: 'ACTIVE',
            createdAt: nowIso,
          },
        ],
        tables: [...prev.tables, ...newTables],
        categories: [
          ...prev.categories,
          {
            id: makeId('cat'),
            restaurantId: restId,
            name: 'Main Menu',
            sortOrder: 1,
            isActive: true,
          },
        ],
        settings: [
          ...prev.settings,
          {
            restaurantId: restId,
            currency: 'INR',
            timezone: 'Asia/Kolkata',
            invoicePrefix: cleanSlug.slice(0, 3).toUpperCase() || 'INV',
            nextInvoiceSeq: 1,
            taxMode: 'EXCLUSIVE',
            defaultTaxRate: 5,
            enableRounding: true,
          },
        ],
        auditLogs: [
          ...prev.auditLogs,
          {
            id: makeId('aud'),
            restaurantId: restId,
            actorUserId: currentUser?.id ?? 'user-superadmin',
            actorName: currentUser?.name ?? 'Platform Admin',
            action: 'TENANT_CREATED',
            entityType: 'Restaurant',
            entityId: cleanSlug,
            reason: `Onboarded with 15 tables and owner ${input.ownerEmail}`,
            createdAt: nowIso,
          },
        ],
      }));

      return { ok: true, id: restId };
    },
    [currentUser, db.restaurants, db.users],
  );

  const toggleRestaurantStatus = useCallback(
    (restaurantId: string, status: RestaurantStatus) => {
      setDb((prev) => ({
        ...prev,
        restaurants: prev.restaurants.map((r) =>
          r.id === restaurantId ? { ...r, status } : r,
        ),
      }));
    },
    [],
  );

  const saveTable = useCallback(
    (input: {
      id?: string;
      tableNumber: string;
      name?: string;
      capacity: number;
      status?: TableStatus;
      isActive?: boolean;
    }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const cleanNum = input.tableNumber.trim().toUpperCase();
      if (!cleanNum) return { ok: false, error: 'Table number is required.' };

      const duplicate = db.tables.some(
        (t) =>
          t.restaurantId === tenantId &&
          t.tableNumber.toUpperCase() === cleanNum &&
          t.id !== input.id,
      );
      if (duplicate) {
        return { ok: false, error: `Table ${cleanNum} already exists.` };
      }

      if (input.id) {
        setDb((prev) => ({
          ...prev,
          tables: prev.tables.map((t) =>
            t.id === input.id && t.restaurantId === tenantId
              ? {
                  ...t,
                  tableNumber: cleanNum,
                  name: input.name?.trim() || undefined,
                  capacity: Math.max(1, input.capacity),
                  status: input.status ?? t.status,
                  isActive: input.isActive ?? t.isActive,
                }
              : t,
          ),
        }));
        return { ok: true, id: input.id };
      }

      const newId = makeId('tbl');
      const nextSort =
        db.tables.filter((t) => t.restaurantId === tenantId).length + 1;
      setDb((prev) => ({
        ...prev,
        tables: [
          ...prev.tables,
          {
            id: newId,
            restaurantId: tenantId,
            tableNumber: cleanNum,
            name: input.name?.trim() || `Table ${cleanNum}`,
            capacity: Math.max(1, input.capacity),
            status: input.status ?? 'AVAILABLE',
            sortOrder: nextSort,
            isActive: input.isActive ?? true,
          },
        ],
      }));
      return { ok: true, id: newId };
    },
    [db.tables, tenantId],
  );

  const updateTableStatus = useCallback(
    (tableId: string, status: TableStatus) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId && t.restaurantId === tenantId ? { ...t, status } : t,
        ),
      }));
    },
    [tenantId],
  );

  const transferOrderToTable = useCallback(
    (fromTableId: string, toTableId: string, reason: string): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      if (fromTableId === toTableId) {
        return { ok: false, error: 'Source and target table cannot be the same.' };
      }

      const sourceTable = db.tables.find(
        (t) => t.id === fromTableId && t.restaurantId === tenantId,
      );
      const targetTable = db.tables.find(
        (t) => t.id === toTableId && t.restaurantId === tenantId,
      );
      if (!sourceTable || !targetTable || !targetTable.isActive) {
        return { ok: false, error: 'Target table is unavailable.' };
      }

      const activeOnTarget = db.orders.some(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === toTableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      if (activeOnTarget) {
        return {
          ok: false,
          error: `${targetTable.tableNumber} already has an active order.`,
        };
      }

      const activeOrder = db.orders.find(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === fromTableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      if (!activeOrder) {
        return { ok: false, error: 'No active order found on source table.' };
      }

      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === activeOrder.id ? { ...o, tableId: toTableId } : o,
        ),
        tables: prev.tables.map((t) => {
          if (t.id === fromTableId) return { ...t, status: 'AVAILABLE' };
          if (t.id === toTableId) return { ...t, status: 'OCCUPIED' };
          return t;
        }),
        auditLogs: [
          ...prev.auditLogs,
          {
            id: makeId('aud'),
            restaurantId: tenantId,
            actorUserId: currentUser?.id ?? 'unknown',
            actorName: currentUser?.name ?? 'Staff',
            action: 'ORDER_TABLE_TRANSFER',
            entityType: 'Order',
            entityId: activeOrder.orderNumber,
            reason:
              reason.trim() ||
              `Moved from ${sourceTable.tableNumber} to ${targetTable.tableNumber}`,
            createdAt: new Date().toISOString(),
          },
        ],
      }));

      return { ok: true };
    },
    [currentUser, db.orders, db.tables, tenantId],
  );

  const mergeTableOrders = useCallback(
    (sourceTableId: string, targetTableId: string, reason: string): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      if (sourceTableId === targetTableId) {
        return { ok: false, error: 'Select two different occupied tables.' };
      }

      const sourceTable = db.tables.find(
        (t) => t.id === sourceTableId && t.restaurantId === tenantId,
      );
      const targetTable = db.tables.find(
        (t) => t.id === targetTableId && t.restaurantId === tenantId,
      );
      if (!sourceTable || !targetTable) {
        return { ok: false, error: 'Table not found.' };
      }

      const sourceOrder = db.orders.find(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === sourceTableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      const targetOrder = db.orders.find(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === targetTableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );

      if (!sourceOrder || !targetOrder) {
        return { ok: false, error: 'Both tables must have active orders to merge.' };
      }

      setDb((prev) => {
        const tenantSet =
          prev.settings.find((s) => s.restaurantId === tenantId) ?? null;
        const mergedItems = [
          ...targetOrder.items,
          ...sourceOrder.items.map((it) => ({
            ...it,
            id: makeId('oi'),
            orderId: targetOrder.id,
          })),
        ];
        const recalculated = recalculateOrder(
          {
            ...targetOrder,
            items: mergedItems,
            discountAmount: round2(
              targetOrder.discountAmount + sourceOrder.discountAmount,
            ),
            notes: [targetOrder.notes, sourceOrder.notes]
              .filter(Boolean)
              .join(' | ') || undefined,
          },
          tenantSet,
        );

        return {
          ...prev,
          orders: prev.orders.map((o) => {
            if (o.id === targetOrder.id) return recalculated;
            if (o.id === sourceOrder.id) {
              return {
                ...o,
                status: 'CANCELLED',
                closedAt: new Date().toISOString(),
              };
            }
            return o;
          }),
          tables: prev.tables.map((t) =>
            t.id === sourceTableId ? { ...t, status: 'AVAILABLE' } : t,
          ),
          auditLogs: [
            ...prev.auditLogs,
            {
              id: makeId('aud'),
              restaurantId: tenantId,
              actorUserId: currentUser?.id ?? 'unknown',
              actorName: currentUser?.name ?? 'Staff',
              action: 'ORDER_TABLE_MERGED',
              entityType: 'Order',
              entityId: targetOrder.orderNumber,
              reason:
                reason.trim() ||
                `Merged ${sourceTable.tableNumber} (${sourceOrder.orderNumber}) into ${targetTable.tableNumber}`,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      });

      return { ok: true };
    },
    [currentUser, db.orders, db.tables, tenantId],
  );

  const saveCategory = useCallback(
    (input: { id?: string; name: string; isActive?: boolean }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const cleanName = input.name.trim();
      if (!cleanName) return { ok: false, error: 'Category name is required.' };

      const duplicate = db.categories.some(
        (c) =>
          c.restaurantId === tenantId &&
          c.name.toLowerCase() === cleanName.toLowerCase() &&
          c.id !== input.id,
      );
      if (duplicate) {
        return { ok: false, error: 'Category name already exists.' };
      }

      if (input.id) {
        setDb((prev) => ({
          ...prev,
          categories: prev.categories.map((c) =>
            c.id === input.id && c.restaurantId === tenantId
              ? { ...c, name: cleanName, isActive: input.isActive ?? c.isActive }
              : c,
          ),
        }));
        return { ok: true, id: input.id };
      }

      const newId = makeId('cat');
      const nextSort =
        db.categories.filter((c) => c.restaurantId === tenantId).length + 1;
      setDb((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          {
            id: newId,
            restaurantId: tenantId,
            name: cleanName,
            sortOrder: nextSort,
            isActive: input.isActive ?? true,
          },
        ],
      }));
      return { ok: true, id: newId };
    },
    [db.categories, tenantId],
  );

  const saveProduct = useCallback(
    (input: {
      id?: string;
      categoryId: string;
      name: string;
      description?: string;
      price: number;
      taxType: TaxClassification;
      customTaxRate?: number;
      isAvailable: boolean;
      isActive?: boolean;
    }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      if (!input.name.trim()) {
        return { ok: false, error: 'Product name is required.' };
      }
      const taxRate = taxRateFromClassification(
        input.taxType,
        input.customTaxRate ?? 0,
      );

      if (input.id) {
        setDb((prev) => ({
          ...prev,
          products: prev.products.map((p) =>
            p.id === input.id && p.restaurantId === tenantId
              ? {
                  ...p,
                  categoryId: input.categoryId,
                  name: input.name.trim(),
                  description: input.description?.trim() || undefined,
                  price: round2(Math.max(0, input.price)),
                  taxType: input.taxType,
                  taxRate,
                  isAvailable: input.isAvailable,
                  isActive: input.isActive ?? p.isActive,
                }
              : p,
          ),
        }));
        return { ok: true, id: input.id };
      }

      const newId = makeId('prod');
      setDb((prev) => ({
        ...prev,
        products: [
          ...prev.products,
          {
            id: newId,
            restaurantId: tenantId,
            categoryId: input.categoryId,
            name: input.name.trim(),
            description: input.description?.trim() || undefined,
            price: round2(Math.max(0, input.price)),
            taxType: input.taxType,
            taxRate,
            isAvailable: input.isAvailable,
            isActive: input.isActive ?? true,
          },
        ],
      }));
      return { ok: true, id: newId };
    },
    [tenantId],
  );

  const toggleProductAvailability = useCallback(
    (productId: string) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId && p.restaurantId === tenantId
            ? { ...p, isAvailable: !p.isAvailable }
            : p,
        ),
      }));
    },
    [tenantId],
  );

  const openOrGetTableOrder = useCallback(
    (tableId: string): Order | null => {
      if (!tenantId) return null;
      const existing = db.orders.find(
        (o) =>
          o.restaurantId === tenantId &&
          o.tableId === tableId &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      if (existing) return existing;

      const table = db.tables.find(
        (t) => t.id === tableId && t.restaurantId === tenantId,
      );
      if (!table) return null;

      const orderCount =
        db.orders.filter((o) => o.restaurantId === tenantId).length + 1001;
      const newOrder: Order = {
        id: makeId('ord'),
        restaurantId: tenantId,
        tableId,
        createdById: currentUser?.id ?? 'unknown',
        orderNumber: `ORD-${orderCount}`,
        status: 'OPEN',
        kitchenStatus: 'PENDING',
        subtotal: 0,
        discountAmount: 0,
        taxAmount: 0,
        grandTotal: 0,
        openedAt: new Date().toISOString(),
        items: [],
      };

      setDb((prev) => ({
        ...prev,
        orders: [...prev.orders, newOrder],
        tables: prev.tables.map((t) =>
          t.id === tableId ? { ...t, status: 'OCCUPIED' } : t,
        ),
      }));

      return newOrder;
    },
    [currentUser, db.orders, db.tables, tenantId],
  );

  const addItemToOrder = useCallback(
    (orderId: string, productId: string) => {
      if (!tenantId) return;
      const product = db.products.find(
        (p) => p.id === productId && p.restaurantId === tenantId && p.isAvailable,
      );
      if (!product) return;

      setDb((prev) => {
        const tenantSet =
          prev.settings.find((s) => s.restaurantId === tenantId) ?? null;
        return {
          ...prev,
          orders: prev.orders.map((order) => {
            if (order.id !== orderId || order.restaurantId !== tenantId) {
              return order;
            }
            const existingItem = order.items.find(
              (item) => item.productId === product.id && !item.notes,
            );
            let nextItems: OrderItem[];
            if (existingItem) {
              nextItems = order.items.map((item) =>
                item.id === existingItem.id
                  ? {
                      ...item,
                      quantity: item.quantity + 1,
                      lineTotal: round2(
                        item.unitPriceSnapshot * (item.quantity + 1),
                      ),
                    }
                  : item,
              );
            } else {
              nextItems = [
                ...order.items,
                {
                  id: makeId('oi'),
                  restaurantId: tenantId,
                  orderId: order.id,
                  productId: product.id,
                  productNameSnapshot: product.name,
                  unitPriceSnapshot: product.price,
                  taxRateSnapshot: product.taxRate,
                  quantity: 1,
                  lineTotal: product.price,
                },
              ];
            }
            return recalculateOrder({ ...order, items: nextItems }, tenantSet);
          }),
        };
      });
    },
    [db.products, tenantId],
  );

  const updateOrderItemQty = useCallback(
    (orderId: string, itemId: string, delta: number) => {
      if (!tenantId) return;
      setDb((prev) => {
        const tenantSet =
          prev.settings.find((s) => s.restaurantId === tenantId) ?? null;
        const removedOnSentLogs: PosDatabaseState['auditLogs'] = [];

        const nextOrders = prev.orders.map((order) => {
          if (order.id !== orderId || order.restaurantId !== tenantId) {
            return order;
          }
          const nextItems = order.items
            .map((item) => {
              if (item.id !== itemId) return item;
              const nextQty = item.quantity + delta;
              if (nextQty <= 0) {
                if (order.status === 'SENT') {
                  removedOnSentLogs.push({
                    id: makeId('aud'),
                    restaurantId: tenantId,
                    actorUserId: currentUser?.id ?? 'unknown',
                    actorName: currentUser?.name ?? 'Staff',
                    action: 'ORDER_ITEM_REMOVED',
                    entityType: 'Order',
                    entityId: order.orderNumber,
                    reason: `Removed ${item.productNameSnapshot} after kitchen send`,
                    createdAt: new Date().toISOString(),
                  });
                }
                return null;
              }
              return {
                ...item,
                quantity: nextQty,
                lineTotal: round2(item.unitPriceSnapshot * nextQty),
              };
            })
            .filter((x): x is OrderItem => x !== null);

          return recalculateOrder({ ...order, items: nextItems }, tenantSet);
        });

        return {
          ...prev,
          orders: nextOrders,
          auditLogs:
            removedOnSentLogs.length > 0
              ? [...prev.auditLogs, ...removedOnSentLogs]
              : prev.auditLogs,
        };
      });
    },
    [currentUser, tenantId],
  );

  const updateOrderItemNotes = useCallback(
    (orderId: string, itemId: string, notes: string) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((order) => {
          if (order.id !== orderId || order.restaurantId !== tenantId) {
            return order;
          }
          return {
            ...order,
            items: order.items.map((item) =>
              item.id === itemId
                ? { ...item, notes: notes || undefined }
                : item,
            ),
          };
        }),
      }));
    },
    [tenantId],
  );

  const updateOrderDetails = useCallback(
    (
      orderId: string,
      patch: { notes?: string; discountAmount?: number },
    ) => {
      if (!tenantId) return;
      setDb((prev) => {
        const tenantSet =
          prev.settings.find((s) => s.restaurantId === tenantId) ?? null;
        return {
          ...prev,
          orders: prev.orders.map((order) => {
            if (order.id !== orderId || order.restaurantId !== tenantId) {
              return order;
            }
            const updated: Order = {
              ...order,
              notes: patch.notes !== undefined ? patch.notes : order.notes,
              discountAmount:
                patch.discountAmount !== undefined
                  ? Math.max(0, patch.discountAmount)
                  : order.discountAmount,
            };
            return recalculateOrder(updated, tenantSet);
          }),
        };
      });
    },
    [tenantId],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, reason?: string) => {
      if (!tenantId) return;
      const targetOrder = db.orders.find(
        (o) => o.id === orderId && o.restaurantId === tenantId,
      );
      if (!targetOrder) return;

      const isClosing = status === 'COMPLETED' || status === 'CANCELLED';

      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                closedAt: isClosing ? new Date().toISOString() : o.closedAt,
              }
            : o,
        ),
        tables: isClosing
          ? prev.tables.map((t) =>
              t.id === targetOrder.tableId ? { ...t, status: 'AVAILABLE' } : t,
            )
          : prev.tables,
        auditLogs:
          status === 'CANCELLED'
            ? [
                ...prev.auditLogs,
                {
                  id: makeId('aud'),
                  restaurantId: tenantId,
                  actorUserId: currentUser?.id ?? 'unknown',
                  actorName: currentUser?.name ?? 'Staff',
                  action: 'ORDER_CANCELLED',
                  entityType: 'Order',
                  entityId: targetOrder.orderNumber,
                  reason: reason?.trim() || 'Order cancelled',
                  createdAt: new Date().toISOString(),
                },
              ]
            : prev.auditLogs,
      }));
    },
    [currentUser, db.orders, tenantId],
  );

  const updateKitchenStatus = useCallback(
    (orderId: string, kitchenStatus: KitchenStatus) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId && o.restaurantId === tenantId
            ? { ...o, kitchenStatus }
            : o,
        ),
      }));
    },
    [tenantId],
  );

  const checkoutExpressOrder = useCallback(
    (input: {
      items: { productId: string; quantity: number }[];
      method: PaymentMethod;
      orderType: 'COUNTER' | 'PARCEL';
      discountAmount?: number;
      customerName?: string;
      customerPhone?: string;
      reference?: string;
    }): ActionResult & { tokenNumber?: string } => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      if (input.items.length === 0) {
        return { ok: false, error: 'Tap at least one item to generate bill.' };
      }

      const settingsForTenant =
        db.settings.find((s) => s.restaurantId === tenantId) ?? null;
      const prefix = settingsForTenant?.invoicePrefix || 'INV';
      const invSeq = settingsForTenant?.nextInvoiceSeq ?? 1;
      const tokenSeq = settingsForTenant?.nextExpressToken ?? 1;
      const invoiceNumber = `${prefix}-${String(invSeq).padStart(4, '0')}`;
      const tokenNumber = `TOK-${String(tokenSeq).padStart(3, '0')}`;

      const orderId = makeId('ord');
      const invoiceId = makeId('inv');
      const nowIso = new Date().toISOString();

      const builtItems: OrderItem[] = [];
      for (const reqItem of input.items) {
        const prod = db.products.find(
          (p) =>
            p.id === reqItem.productId &&
            p.restaurantId === tenantId &&
            p.isAvailable,
        );
        if (!prod || reqItem.quantity <= 0) continue;
        builtItems.push({
          id: makeId('oi'),
          restaurantId: tenantId,
          orderId,
          productId: prod.id,
          productNameSnapshot: prod.name,
          unitPriceSnapshot: prod.price,
          taxRateSnapshot: prod.taxRate,
          quantity: reqItem.quantity,
          lineTotal: round2(prod.price * reqItem.quantity),
        });
      }

      if (builtItems.length === 0) {
        return { ok: false, error: 'Selected items are unavailable.' };
      }

      const totals = calculateOrderTotals({
        items: builtItems,
        discountAmount: input.discountAmount ?? 0,
        taxMode: settingsForTenant?.taxMode ?? 'EXCLUSIVE',
        enableRounding: settingsForTenant?.enableRounding ?? true,
      });

      const tableLabel =
        input.orderType === 'PARCEL'
          ? `Parcel (${tokenNumber})`
          : `Counter (${tokenNumber})`;

      const newOrder: Order = {
        id: orderId,
        restaurantId: tenantId,
        tableId: `${tenantId}-express`,
        createdById: currentUser?.id ?? 'express-pos',
        orderNumber: tokenNumber,
        source: 'EXPRESS',
        tokenNumber,
        status: 'COMPLETED',
        kitchenStatus: 'PENDING',
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        openedAt: nowIso,
        closedAt: nowIso,
        items: builtItems,
      };

      const newInvoice: Invoice = {
        id: invoiceId,
        restaurantId: tenantId,
        orderId,
        tableNumber: tableLabel,
        invoiceNumber,
        tokenNumber,
        orderMode:
          input.orderType === 'PARCEL' ? 'EXPRESS_PARCEL' : 'EXPRESS_COUNTER',
        cashierName: currentUser?.name ?? 'Express Counter',
        customerName: input.customerName?.trim() || undefined,
        customerPhone: input.customerPhone?.trim() || undefined,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        roundOffAmount: totals.roundOffAmount,
        grandTotal: totals.grandTotal,
        paidAmount: totals.grandTotal,
        status: 'PAID',
        reprintCount: 0,
        issuedAt: nowIso,
        lineItemsSnapshot: builtItems.map((it) => ({
          productName: it.productNameSnapshot,
          unitPrice: it.unitPriceSnapshot,
          taxRate: it.taxRateSnapshot,
          quantity: it.quantity,
          lineTotal: it.lineTotal,
        })),
      };

      const newPayment = {
        id: makeId('pay'),
        restaurantId: tenantId,
        invoiceId,
        recordedById: currentUser?.id ?? 'express-pos',
        method: input.method,
        amount: totals.grandTotal,
        reference: input.reference?.trim() || `Express ${tokenNumber}`,
        paidAt: nowIso,
      };

      setDb((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        invoices: [newInvoice, ...prev.invoices],
        payments: [newPayment, ...prev.payments],
        settings: prev.settings.map((s) =>
          s.restaurantId === tenantId
            ? {
                ...s,
                nextInvoiceSeq: invSeq + 1,
                nextExpressToken: tokenSeq + 1,
              }
            : s,
        ),
      }));

      return { ok: true, id: invoiceId, tokenNumber };
    },
    [currentUser, db.products, db.settings, tenantId],
  );

  const submitCustomerQrOrder = useCallback(
    (input: {
      restaurantId: string;
      tableNumber: string;
      items: { productId: string; quantity: number; notes?: string }[];
      customerName?: string;
      customerPhone?: string;
      orderNotes?: string;
    }): ActionResult => {
      const rest = db.restaurants.find((r) => r.id === input.restaurantId);
      if (!rest || rest.status === 'SUSPENDED') {
        return { ok: false, error: 'Restaurant is currently unavailable.' };
      }
      const table = db.tables.find(
        (t) =>
          t.restaurantId === input.restaurantId &&
          t.tableNumber.toLowerCase() === input.tableNumber.toLowerCase() &&
          t.isActive,
      );
      if (!table) {
        return { ok: false, error: 'Table not found or inactive.' };
      }
      if (input.items.length === 0) {
        return { ok: false, error: 'Add at least one dish before ordering.' };
      }

      const nowIso = new Date().toISOString();
      const targetOrder = db.orders.find(
        (o) =>
          o.restaurantId === input.restaurantId &&
          o.tableId === table.id &&
          (o.status === 'OPEN' || o.status === 'SENT'),
      );
      const settingsForRest =
        db.settings.find((s) => s.restaurantId === input.restaurantId) ?? null;

      const orderId = targetOrder?.id ?? makeId('ord');
      const incomingItems: OrderItem[] = [];
      for (const req of input.items) {
        const prod = db.products.find(
          (p) =>
            p.id === req.productId &&
            p.restaurantId === input.restaurantId &&
            p.isAvailable,
        );
        if (!prod || req.quantity <= 0) continue;
        incomingItems.push({
          id: makeId('oi'),
          restaurantId: input.restaurantId,
          orderId,
          productId: prod.id,
          productNameSnapshot: prod.name,
          unitPriceSnapshot: prod.price,
          taxRateSnapshot: prod.taxRate,
          quantity: req.quantity,
          notes: req.notes?.trim() || undefined,
          lineTotal: round2(prod.price * req.quantity),
        });
      }

      if (incomingItems.length === 0) {
        return { ok: false, error: 'Selected items are currently unavailable.' };
      }

      const mergedItems = [...(targetOrder?.items ?? [])];
      for (const inc of incomingItems) {
        const matchIdx = mergedItems.findIndex(
          (m) => m.productId === inc.productId && (m.notes ?? '') === (inc.notes ?? ''),
        );
        if (matchIdx >= 0) {
          const prevItem = mergedItems[matchIdx];
          const nextQty = prevItem.quantity + inc.quantity;
          mergedItems[matchIdx] = {
            ...prevItem,
            quantity: nextQty,
            lineTotal: round2(prevItem.unitPriceSnapshot * nextQty),
          };
        } else {
          mergedItems.push(inc);
        }
      }

      const totals = calculateOrderTotals({
        items: mergedItems,
        discountAmount: targetOrder?.discountAmount ?? 0,
        taxMode: settingsForRest?.taxMode ?? 'EXCLUSIVE',
        enableRounding: settingsForRest?.enableRounding ?? true,
      });

      const orderCount =
        db.orders.filter((o) => o.restaurantId === input.restaurantId).length +
        1001;
      const guestTag = input.customerName?.trim()
        ? `Guest: ${input.customerName.trim()}`
        : 'Table QR Self-Order';
      const combinedNotes = [
        targetOrder?.notes,
        input.orderNotes?.trim() ? `${guestTag} (${input.orderNotes.trim()})` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      setDb((prev) => ({
        ...prev,
        orders: targetOrder
          ? prev.orders.map((o) =>
              o.id === targetOrder.id
                ? {
                    ...o,
                    source: 'QR_MENU',
                    status: 'SENT',
                    kitchenStatus: 'PENDING',
                    notes: combinedNotes || o.notes,
                    subtotal: totals.subtotal,
                    taxAmount: totals.taxAmount,
                    grandTotal: totals.grandTotal,
                    items: mergedItems,
                  }
                : o,
            )
          : [
              ...prev.orders,
              {
                id: orderId,
                restaurantId: input.restaurantId,
                tableId: table.id,
                createdById: 'customer-qr',
                orderNumber: `ORD-${orderCount}`,
                source: 'QR_MENU',
                status: 'SENT',
                kitchenStatus: 'PENDING',
                notes: combinedNotes || guestTag,
                subtotal: totals.subtotal,
                discountAmount: 0,
                taxAmount: totals.taxAmount,
                grandTotal: totals.grandTotal,
                openedAt: nowIso,
                items: mergedItems,
              },
            ],
        tables: prev.tables.map((t) =>
          t.id === table.id ? { ...t, status: 'OCCUPIED' } : t,
        ),
        auditLogs: [
          {
            id: makeId('aud'),
            restaurantId: input.restaurantId,
            actorUserId: 'customer-qr',
            actorName: input.customerName?.trim() || `Table ${table.tableNumber} Guest`,
            action: 'CUSTOMER_QR_ORDER',
            entityType: 'ORDER',
            entityId: orderId,
            reason: `Self-ordered ${incomingItems.length} line(s) from QR on ${table.tableNumber}`,
            createdAt: nowIso,
          },
          ...prev.auditLogs,
        ],
      }));

      return { ok: true, id: orderId };
    },
    [db.orders, db.products, db.restaurants, db.settings, db.tables],
  );

  const generateCustomerQrInvoice = useCallback(
    (input: {
      restaurantId: string;
      orderId: string;
      customerName?: string;
      customerPhone?: string;
    }): ActionResult => {
      const order = db.orders.find(
        (o) => o.id === input.orderId && o.restaurantId === input.restaurantId,
      );
      if (!order || order.items.length === 0) {
        return { ok: false, error: 'Order not found or has no items.' };
      }
      const existing = db.invoices.find(
        (i) => i.orderId === order.id && i.restaurantId === input.restaurantId,
      );
      if (existing) {
        return { ok: true, id: existing.id };
      }
      const settingsForRest =
        db.settings.find((s) => s.restaurantId === input.restaurantId) ?? null;
      const prefix = settingsForRest?.invoicePrefix || 'INV';
      const seq = settingsForRest?.nextInvoiceSeq ?? 1;
      const invoiceNumber = `${prefix}-${String(seq).padStart(4, '0')}`;
      const totals = calculateOrderTotals({
        items: order.items,
        discountAmount: order.discountAmount,
        taxMode: settingsForRest?.taxMode ?? 'EXCLUSIVE',
        enableRounding: settingsForRest?.enableRounding ?? true,
      });
      const table = db.tables.find((t) => t.id === order.tableId);
      const invoiceId = makeId('inv');
      const nowIso = new Date().toISOString();

      const newInv: Invoice = {
        id: invoiceId,
        restaurantId: input.restaurantId,
        orderId: order.id,
        tableNumber: table?.tableNumber ?? 'Table',
        invoiceNumber,
        orderMode: 'QR_SELF',
        cashierName: 'Table QR Self-Checkout',
        customerName: input.customerName?.trim() || undefined,
        customerPhone: input.customerPhone?.trim() || undefined,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        roundOffAmount: totals.roundOffAmount,
        grandTotal: totals.grandTotal,
        paidAmount: 0,
        status: 'UNPAID',
        reprintCount: 0,
        issuedAt: nowIso,
        lineItemsSnapshot: order.items.map((item) => ({
          productName: item.productNameSnapshot,
          unitPrice: item.unitPriceSnapshot,
          taxRate: item.taxRateSnapshot,
          quantity: item.quantity,
          notes: item.notes,
          lineTotal: item.lineTotal,
        })),
      };

      setDb((prev) => ({
        ...prev,
        invoices: [newInv, ...prev.invoices],
        orders: prev.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'COMPLETED',
                closedAt: nowIso,
                subtotal: totals.subtotal,
                taxAmount: totals.taxAmount,
                grandTotal: totals.grandTotal,
              }
            : o,
        ),
        tables: prev.tables.map((t) =>
          t.id === order.tableId ? { ...t, status: 'AVAILABLE' } : t,
        ),
        settings: prev.settings.map((s) =>
          s.restaurantId === input.restaurantId
            ? { ...s, nextInvoiceSeq: seq + 1 }
            : s,
        ),
      }));

      return { ok: true, id: invoiceId };
    },
    [db.invoices, db.orders, db.settings, db.tables],
  );

  const recordCustomerQrPayment = useCallback(
    (input: {
      restaurantId: string;
      invoiceId: string;
      method: PaymentMethod;
      amount: number;
      reference?: string;
    }): ActionResult => {
      const inv = db.invoices.find(
        (i) => i.id === input.invoiceId && i.restaurantId === input.restaurantId,
      );
      if (!inv) return { ok: false, error: 'Invoice not found.' };
      if (inv.status === 'VOID') {
        return { ok: false, error: 'Cannot pay a voided invoice.' };
      }
      const remaining = round2(Math.max(0, inv.grandTotal - inv.paidAmount));
      if (remaining <= 0) {
        return { ok: true, id: inv.id };
      }
      const payAmt = round2(Math.min(input.amount, remaining));
      const newPaid = round2(inv.paidAmount + payAmt);
      const nextStatus: Invoice['status'] =
        newPaid >= inv.grandTotal ? 'PAID' : 'PARTIALLY_PAID';
      const nowIso = new Date().toISOString();

      setDb((prev) => ({
        ...prev,
        payments: [
          {
            id: makeId('pay'),
            restaurantId: input.restaurantId,
            invoiceId: inv.id,
            recordedById: 'customer-qr',
            method: input.method,
            amount: payAmt,
            reference: input.reference?.trim() || 'QR Self-Pay',
            paidAt: nowIso,
          },
          ...prev.payments,
        ],
        invoices: prev.invoices.map((i) =>
          i.id === inv.id
            ? { ...i, paidAmount: newPaid, status: nextStatus }
            : i,
        ),
      }));

      return { ok: true, id: inv.id };
    },
    [db.invoices],
  );

  const generateInvoiceFromOrder = useCallback(
    (
      orderId: string,
      customer?: { name?: string; phone?: string },
    ): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const order = db.orders.find(
        (o) => o.id === orderId && o.restaurantId === tenantId,
      );
      if (!order) return { ok: false, error: 'Order not found.' };
      if (order.items.length === 0) {
        return { ok: false, error: 'Add at least one item before billing.' };
      }

      const existingInvoice = db.invoices.find(
        (i) => i.orderId === order.id && i.restaurantId === tenantId,
      );
      if (existingInvoice) {
        return { ok: true, id: existingInvoice.id };
      }

      const settingsForTenant =
        db.settings.find((s) => s.restaurantId === tenantId) ?? null;
      const prefix = settingsForTenant?.invoicePrefix || 'INV';
      const seq = settingsForTenant?.nextInvoiceSeq ?? 1;
      const invoiceNumber = `${prefix}-${String(seq).padStart(4, '0')}`;

      const totals = calculateOrderTotals({
        items: order.items,
        discountAmount: order.discountAmount,
        taxMode: settingsForTenant?.taxMode ?? 'EXCLUSIVE',
        enableRounding: settingsForTenant?.enableRounding ?? true,
      });

      const table = db.tables.find((t) => t.id === order.tableId);
      const invoiceId = makeId('inv');
      const nowIso = new Date().toISOString();

      const newInvoice: Invoice = {
        id: invoiceId,
        restaurantId: tenantId,
        orderId: order.id,
        tableNumber: table?.tableNumber ?? 'Table',
        invoiceNumber,
        cashierName: currentUser?.name,
        customerName: customer?.name?.trim() || undefined,
        customerPhone: customer?.phone?.trim() || undefined,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        roundOffAmount: totals.roundOffAmount,
        grandTotal: totals.grandTotal,
        paidAmount: 0,
        status: 'UNPAID',
        reprintCount: 0,
        issuedAt: nowIso,
        lineItemsSnapshot: order.items.map((item) => ({
          productName: item.productNameSnapshot,
          unitPrice: item.unitPriceSnapshot,
          taxRate: item.taxRateSnapshot,
          quantity: item.quantity,
          notes: item.notes,
          lineTotal: item.lineTotal,
        })),
      };

      setDb((prev) => ({
        ...prev,
        invoices: [newInvoice, ...prev.invoices],
        orders: prev.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'COMPLETED',
                closedAt: nowIso,
                subtotal: totals.subtotal,
                taxAmount: totals.taxAmount,
                grandTotal: totals.grandTotal,
              }
            : o,
        ),
        tables: prev.tables.map((t) =>
          t.id === order.tableId ? { ...t, status: 'AVAILABLE' } : t,
        ),
        settings: prev.settings.map((s) =>
          s.restaurantId === tenantId
            ? { ...s, nextInvoiceSeq: seq + 1 }
            : s,
        ),
      }));

      return { ok: true, id: invoiceId };
    },
    [currentUser, db.invoices, db.orders, db.settings, db.tables, tenantId],
  );

  const updateInvoiceCustomer = useCallback(
    (invoiceId: string, customerName?: string, customerPhone?: string) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId && inv.restaurantId === tenantId
            ? {
                ...inv,
                customerName: customerName?.trim() || undefined,
                customerPhone: customerPhone?.trim() || undefined,
              }
            : inv,
        ),
      }));
    },
    [tenantId],
  );

  const recordPayment = useCallback(
    (input: {
      invoiceId: string;
      method: PaymentMethod;
      amount: number;
      reference?: string;
    }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const invoice = db.invoices.find(
        (i) => i.id === input.invoiceId && i.restaurantId === tenantId,
      );
      if (!invoice) return { ok: false, error: 'Invoice not found.' };
      if (invoice.status === 'VOID') {
        return { ok: false, error: 'Cannot record payment on a voided invoice.' };
      }

      const amount = round2(input.amount);
      if (amount <= 0) {
        return { ok: false, error: 'Payment amount must be greater than zero.' };
      }

      const remaining = round2(invoice.grandTotal - invoice.paidAmount);
      if (amount > remaining) {
        return {
          ok: false,
          error: `Amount exceeds remaining balance (${remaining.toFixed(2)}).`,
        };
      }

      const nextPaid = round2(invoice.paidAmount + amount);
      const nextStatus: Invoice['status'] =
        nextPaid >= invoice.grandTotal ? 'PAID' : 'PARTIALLY_PAID';

      setDb((prev) => ({
        ...prev,
        payments: [
          ...prev.payments,
          {
            id: makeId('pay'),
            restaurantId: tenantId,
            invoiceId: invoice.id,
            recordedById: currentUser?.id ?? 'unknown',
            method: input.method,
            amount,
            reference: input.reference?.trim() || undefined,
            paidAt: new Date().toISOString(),
          },
        ],
        invoices: prev.invoices.map((inv) =>
          inv.id === invoice.id
            ? { ...inv, paidAmount: nextPaid, status: nextStatus }
            : inv,
        ),
      }));

      return { ok: true };
    },
    [currentUser, db.invoices, tenantId],
  );

  const incrementReprintCount = useCallback(
    (invoiceId: string) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId && inv.restaurantId === tenantId
            ? { ...inv, reprintCount: inv.reprintCount + 1 }
            : inv,
        ),
      }));
    },
    [tenantId],
  );

  const voidInvoice = useCallback(
    (invoiceId: string, reason: string): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const cleanReason = reason.trim();
      if (!cleanReason) {
        return { ok: false, error: 'A void reason is required for audit logs.' };
      }
      const invoice = db.invoices.find(
        (i) => i.id === invoiceId && i.restaurantId === tenantId,
      );
      if (!invoice) return { ok: false, error: 'Invoice not found.' };
      if (invoice.status === 'VOID') {
        return { ok: false, error: 'Invoice is already voided.' };
      }

      const nowIso = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status: 'VOID',
                voidReason: cleanReason,
                voidedById: currentUser?.id,
                voidedAt: nowIso,
              }
            : inv,
        ),
        auditLogs: [
          ...prev.auditLogs,
          {
            id: makeId('aud'),
            restaurantId: tenantId,
            actorUserId: currentUser?.id ?? 'unknown',
            actorName: currentUser?.name ?? 'Staff',
            action: 'INVOICE_VOID',
            entityType: 'Invoice',
            entityId: invoice.invoiceNumber,
            reason: cleanReason,
            createdAt: nowIso,
          },
        ],
      }));
      return { ok: true };
    },
    [currentUser, db.invoices, tenantId],
  );

  const inviteStaffMember = useCallback(
    (input: {
      name: string;
      email: string;
      phone?: string;
      role: RestaurantRole;
    }): ActionResult => {
      if (!tenantId) return { ok: false, error: 'No active restaurant.' };
      const cleanEmail = input.email.trim().toLowerCase();
      if (!input.name.trim() || !cleanEmail) {
        return { ok: false, error: 'Staff name and email are required.' };
      }

      const existingUser = db.users.find(
        (u) => u.email.toLowerCase() === cleanEmail,
      );
      const userId = existingUser ? existingUser.id : makeId('user');

      const alreadyMember = db.memberships.some(
        (m) => m.restaurantId === tenantId && m.userId === userId,
      );
      if (alreadyMember) {
        return {
          ok: false,
          error: 'This user already has a membership in this restaurant.',
        };
      }

      const nowIso = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        users: existingUser
          ? prev.users
          : [
              ...prev.users,
              {
                id: userId,
                name: input.name.trim(),
                email: cleanEmail,
                phone: input.phone?.trim() || undefined,
                isPlatformAdmin: false,
                isActive: true,
              },
            ],
        memberships: [
          ...prev.memberships,
          {
            id: makeId('mem'),
            restaurantId: tenantId,
            userId,
            role: input.role,
            status: 'ACTIVE',
            createdAt: nowIso,
          },
        ],
        auditLogs: [
          ...prev.auditLogs,
          {
            id: makeId('aud'),
            restaurantId: tenantId,
            actorUserId: currentUser?.id ?? 'unknown',
            actorName: currentUser?.name ?? 'Admin',
            action: 'STAFF_ADDED',
            entityType: 'Membership',
            entityId: cleanEmail,
            reason: `Assigned role ${input.role}`,
            createdAt: nowIso,
          },
        ],
      }));

      return { ok: true };
    },
    [currentUser, db.memberships, db.users, tenantId],
  );

  const updateMembership = useCallback(
    (
      membershipId: string,
      patch: { role?: RestaurantRole; status?: MembershipStatus },
    ) => {
      if (!tenantId) return;
      const target = db.memberships.find(
        (m) => m.id === membershipId && m.restaurantId === tenantId,
      );
      if (!target) return;

      setDb((prev) => ({
        ...prev,
        memberships: prev.memberships.map((m) =>
          m.id === membershipId ? { ...m, ...patch } : m,
        ),
        auditLogs: [
          ...prev.auditLogs,
          {
            id: makeId('aud'),
            restaurantId: tenantId,
            actorUserId: currentUser?.id ?? 'unknown',
            actorName: currentUser?.name ?? 'Admin',
            action: 'ROLE_OR_STATUS_CHANGED',
            entityType: 'Membership',
            entityId: membershipId,
            reason: `Updated ${patch.role ?? target.role} / ${patch.status ?? target.status}`,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [currentUser, db.memberships, tenantId],
  );

  const updateRestaurantProfileAndSettings = useCallback(
    (input: {
      restaurant: Partial<
        Pick<
          Restaurant,
          | 'name'
          | 'phone'
          | 'email'
          | 'address'
          | 'gstin'
          | 'fssaiNo'
          | 'upiId'
          | 'invoiceFooterNote'
          | 'logoUrl'
          | 'brandColor'
        >
      >;
      settings: Partial<
        Pick<
          RestaurantSetting,
          | 'currency'
          | 'timezone'
          | 'invoicePrefix'
          | 'taxMode'
          | 'defaultTaxRate'
          | 'enableRounding'
        >
      >;
    }) => {
      if (!tenantId) return;
      setDb((prev) => ({
        ...prev,
        restaurants: prev.restaurants.map((r) =>
          r.id === tenantId ? { ...r, ...input.restaurant } : r,
        ),
        settings: prev.settings.map((s) =>
          s.restaurantId === tenantId ? { ...s, ...input.settings } : s,
        ),
      }));
    },
    [tenantId],
  );

  const value: PosContextValue = {
    hydrated,
    nowMs,
    db,
    currentUser,
    activeRestaurant,
    activeMembership,
    activeRole,
    activeSettings,
    userRestaurants,
    tenantTables,
    tenantCategories,
    tenantProducts,
    tenantOrders,
    tenantInvoices,
    tenantPayments,
    tenantMemberships,
    tenantAuditLogs,
    tenantWaitingList,
    addWaitingCustomer,
    seatWaitingCustomer,
    updateWaitingStatus,
    loginWithIdentifier,
    loginAsDemoUser,
    logout,
    switchRestaurant,
    resetDemoData,
    createRestaurantTenant,
    toggleRestaurantStatus,
    saveTable,
    updateTableStatus,
    transferOrderToTable,
    mergeTableOrders,
    saveCategory,
    saveProduct,
    toggleProductAvailability,
    openOrGetTableOrder,
    addItemToOrder,
    updateOrderItemQty,
    updateOrderItemNotes,
    updateOrderDetails,
    updateOrderStatus,
    updateKitchenStatus,
    submitCustomerQrOrder,
    generateCustomerQrInvoice,
    recordCustomerQrPayment,
    checkoutExpressOrder,
    generateInvoiceFromOrder,
    updateInvoiceCustomer,
    recordPayment,
    incrementReprintCount,
    voidInvoice,
    inviteStaffMember,
    updateMembership,
    updateRestaurantProfileAndSettings,
  };

  return (
    <PosStoreContext.Provider value={value}>{children}</PosStoreContext.Provider>
  );
}

export function usePosStore(): PosContextValue {
  const ctx = useContext(PosStoreContext);
  if (!ctx) {
    throw new Error('usePosStore must be used inside PosStoreProvider');
  }
  return ctx;
}
