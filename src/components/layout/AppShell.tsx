'use client';

import {
  Building2,
  ChefHat,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  RotateCcw,
  Settings,
  TrendingUp,
  Users,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useState, type ReactNode } from 'react';
import { usePosStore } from '@/lib/store';
import type { RestaurantRole } from '@/lib/types';
import { Badge } from '../ui/Badge';

interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: ReactNode;
  roles?: RestaurantRole[];
  platformOnly?: boolean;
}

const demoRoleViews = [
  {
    userId: 'user-owner',
    restId: 'rest-demo-bistro',
    label: 'Owner View',
    href: '/dashboard',
  },
  {
    userId: 'user-waiter',
    restId: 'rest-demo-bistro',
    label: 'Waiter View',
    href: '/tables',
  },
  {
    userId: 'user-kitchen',
    restId: 'rest-demo-bistro',
    label: 'Kitchen View',
    href: '/kitchen',
  },
  {
    userId: 'user-cashier',
    restId: 'rest-demo-bistro',
    label: 'Cashier View',
    href: '/invoices',
  },
  {
    userId: 'user-owner',
    restId: 'rest-demo-bistro',
    label: 'QR Table Menu',
    href: '/q/demo-bistro/T04',
  },
  {
    userId: 'user-cashier',
    restId: 'rest-demo-bistro',
    label: 'Fast-Food Express',
    href: '/express',
  },
  {
    userId: 'user-spice-owner',
    restId: 'rest-spice-garden',
    label: '2nd Hotel',
    href: '/tables',
  },
  {
    userId: 'user-superadmin',
    restId: 'rest-demo-bistro',
    label: 'Super Admin',
    href: '/platform',
  },
];

const navItems: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    shortLabel: 'Dash',
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER'],
  },
  {
    href: '/tables',
    label: 'Tables',
    shortLabel: 'Tables',
    icon: <UtensilsCrossed className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER', 'WAITER'],
  },
  {
    href: '/kitchen',
    label: 'Kitchen',
    shortLabel: 'Kitchen',
    icon: <ChefHat className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'KITCHEN', 'WAITER'],
  },
  {
    href: '/invoices',
    label: 'Invoices',
    shortLabel: 'Bills',
    icon: <Receipt className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER'],
  },
  {
    href: '/orders',
    label: 'Orders',
    shortLabel: 'Orders',
    icon: <ClipboardList className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER', 'WAITER'],
  },
  {
    href: '/qr-tables',
    label: 'Table QRs',
    shortLabel: 'QRs',
    icon: <QrCode className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER', 'WAITER'],
  },
  {
    href: '/express',
    label: 'Express Bill',
    shortLabel: 'Express',
    icon: <Zap className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER'],
  },
  {
    href: '/reports',
    label: 'Reports',
    shortLabel: 'Reports',
    icon: <TrendingUp className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN', 'CASHIER'],
  },
  {
    href: '/settings/menu',
    label: 'Menu',
    icon: <FileText className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN'],
  },
  {
    href: '/settings/staff',
    label: 'Staff',
    icon: <Users className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN'],
  },
  {
    href: '/settings/restaurant',
    label: 'Settings',
    icon: <Settings className="h-4 w-4" />,
    roles: ['OWNER', 'ADMIN'],
  },
  {
    href: '/platform',
    label: 'Platform Admin',
    shortLabel: 'Tenants',
    icon: <Building2 className="h-4 w-4" />,
    platformOnly: true,
  },
];

function SidebarNav({
  items,
  onNavigate,
}: {
  items: NavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== '/' && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-sm shadow-rose-700/20'
                : 'text-slate-700 hover:bg-rose-50/80 hover:text-rose-900'
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileBottomNav({
  items,
  moreOpen,
  onToggleMore,
}: {
  items: NavItem[];
  moreOpen: boolean;
  onToggleMore: () => void;
}) {
  const pathname = usePathname();
  const hasMore = items.length > 4;
  const primary = hasMore ? items.slice(0, 4) : items;

  return (
    <nav className="no-print fixed right-3 bottom-2.5 left-3 z-30 flex items-center justify-around rounded-2xl border border-rose-200/80 bg-white/90 px-1.5 py-1.5 shadow-xl shadow-rose-950/10 backdrop-blur-xl ring-1 ring-white/70 lg:hidden">
      {primary.map((item) => {
        const isActive =
          !moreOpen &&
          (pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(`${item.href}/`)));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition ${
              isActive ? 'text-rose-800' : 'text-slate-500'
            }`}
          >
            <span
              className={`rounded-xl px-3 py-1 transition ${
                isActive
                  ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-sm shadow-rose-600/25'
                  : 'text-slate-500'
              }`}
            >
              {item.icon}
            </span>
            <span className="truncate">{item.shortLabel ?? item.label}</span>
          </Link>
        );
      })}
      {hasMore && (
        <button
          type="button"
          onClick={onToggleMore}
          className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition ${
            moreOpen ? 'text-rose-800' : 'text-slate-500'
          }`}
        >
          <span
            className={`rounded-xl px-3 py-1 transition ${
              moreOpen
                ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-sm shadow-rose-600/25'
                : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </span>
          <span className="truncate">More</span>
        </button>
      )}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoBarOpen, setDemoBarOpen] = useState(true);

  const {
    hydrated,
    currentUser,
    activeRestaurant,
    activeRole,
    userRestaurants,
    loginAsDemoUser,
    switchRestaurant,
    logout,
    resetDemoData,
  } = usePosStore();

  const visibleNav = navItems.filter((item) => {
    if (item.platformOnly) {
      return Boolean(currentUser?.isPlatformAdmin);
    }
    if (!activeRole) return true;
    return !item.roles || item.roles.includes(activeRole);
  });

  if (hydrated && !currentUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6">
        <div className="glass-card w-full max-w-md rounded-2xl p-6 text-center">
          <h1 className="text-lg font-semibold text-slate-900">
            Session signed out
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your restaurant staff account or Platform Admin to
            continue.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-700/20 hover:from-rose-700 hover:to-red-800"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-rose-200/70 bg-white/75 backdrop-blur-xl">
        <div className="flex w-full items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="shrink-0 rounded-xl border border-rose-200/80 bg-white/80 p-1.5 text-rose-800 hover:bg-rose-50 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <Link
              href="/dashboard"
              className="flex min-w-0 items-center gap-2 sm:gap-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeRestaurant?.logoUrl || '/tablepar-logo.png'}
                alt={activeRestaurant?.name ?? 'Tablepar Logo'}
                className="h-8 w-8 shrink-0 rounded-xl border border-rose-200 object-cover shadow-xs"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight text-slate-900">
                  {activeRestaurant?.name ?? 'Arkabyte Tablepar'}
                </p>
                <p className="hidden text-[11px] font-medium text-rose-700 sm:block">
                  Crimson POS • Multi-Tenant
                </p>
              </div>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {userRestaurants.length > 1 && (
              <select
                aria-label="Switch restaurant tenant"
                value={activeRestaurant?.id ?? ''}
                onChange={(e) => {
                  switchRestaurant(e.target.value);
                  router.refresh();
                }}
                className="max-w-[110px] truncate rounded-xl border border-rose-200/80 bg-white/80 px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-rose-500 focus:outline-none sm:max-w-none sm:px-2.5"
              >
                {userRestaurants.map((rest) => (
                  <option key={rest.id} value={rest.id}>
                    {rest.name} ({rest.status})
                  </option>
                ))}
              </select>
            )}

            {currentUser && (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-xs font-medium text-slate-700">
                  {currentUser.name}
                </span>
                <Badge tone={currentUser.isPlatformAdmin ? 'sky' : 'rose'}>
                  {currentUser.isPlatformAdmin
                    ? 'SUPER ADMIN'
                    : activeRole ?? 'STAFF'}
                </Badge>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDemoBarOpen((prev) => !prev)}
              className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                demoBarOpen
                  ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                  : 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100/70'
              }`}
            >
              Demo Views
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              title="Reset demo data"
              className="rounded-xl border border-rose-200/80 bg-white/80 p-1.5 text-rose-700 hover:bg-rose-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200/80 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-700" />
              <span className="hidden sm:inline">Switch / Logout</span>
            </button>
          </div>
        </div>
        {demoBarOpen && currentUser && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-blue-200/70 bg-gradient-to-r from-rose-50/80 via-white/85 to-blue-50/85 px-3 py-1.5 sm:px-5">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-blue-700">
              Preview Role:
            </span>
            {demoRoleViews.map((rv) => {
              const active =
                currentUser.id === rv.userId &&
                activeRestaurant?.id === rv.restId;
              return (
                <button
                  key={rv.userId}
                  type="button"
                  onClick={() => {
                    loginAsDemoUser(rv.userId, rv.restId);
                    router.push(rv.href);
                  }}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                      : 'border-blue-200/80 bg-white/90 text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {rv.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <div className="flex w-full flex-1">
        <aside className="no-print hidden w-56 shrink-0 border-r border-rose-200/60 bg-white/65 p-3 backdrop-blur-xl lg:sticky lg:top-[57px] lg:block lg:h-[calc(100vh-57px)] lg:overflow-y-auto">
          <Suspense fallback={null}>
            <SidebarNav items={visibleNav} />
          </Suspense>
        </aside>

        {mobileOpen && (
          <div
            className="no-print fixed inset-0 top-[53px] z-40 bg-rose-950/30 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="flex h-full w-72 flex-col justify-between overflow-y-auto border-r border-rose-200/70 bg-white/92 p-4 shadow-2xl backdrop-blur-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                {currentUser && (
                  <div className="mb-3 flex items-center justify-between rounded-xl border border-rose-200/80 bg-rose-50/70 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {currentUser.name}
                      </p>
                      <p className="truncate text-[11px] text-rose-800/80">
                        {currentUser.email}
                      </p>
                    </div>
                    <Badge
                      tone={currentUser.isPlatformAdmin ? 'sky' : 'rose'}
                    >
                      {currentUser.isPlatformAdmin
                        ? 'ADMIN'
                        : activeRole ?? 'STAFF'}
                    </Badge>
                  </div>
                )}
                <Suspense fallback={null}>
                  <SidebarNav
                    items={visibleNav}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 p-3 pb-24 sm:p-5 sm:pb-24 lg:px-8 lg:py-6 lg:pb-8">
          {activeRestaurant?.status === 'SUSPENDED' &&
          !currentUser?.isPlatformAdmin ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-6 text-rose-800 backdrop-blur-md">
              <h2 className="text-lg font-semibold">
                Tenant Account Suspended
              </h2>
              <p className="mt-1 text-sm">
                This restaurant tenant is currently suspended by the Platform
                Super Admin. Historical records are preserved; contact support
                to reactivate.
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <Suspense fallback={null}>
        <MobileBottomNav
          items={visibleNav}
          moreOpen={mobileOpen}
          onToggleMore={() => setMobileOpen((prev) => !prev)}
        />
      </Suspense>
    </div>
  );
}
