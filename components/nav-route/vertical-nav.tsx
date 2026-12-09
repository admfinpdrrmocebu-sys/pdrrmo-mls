'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Radio,
  Users,
  Archive,
  CalendarDays,
  BookUser,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Moon,
  Sun,
  LayoutGrid,
  Projector,
  Drone,
  Map as MapIcon,
  Bell,
  BellRing,
  BellOff,
  Loader2,
  Siren,
} from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '@/lib/auth';
import { useEoc } from '@/lib/eoc/eoc-context';
import { useTheme } from '@/lib/theme';
import { usePushNotifications } from '@/lib/push/push-context';

export interface NavItemDef {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export const defaultNavItems: NavItemDef[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Logs', href: '/logs', icon: FileText },
  { label: 'Roll Call', href: '/roll-call', icon: Radio },
  { label: 'Attendance & Schedule', href: '/shifts', icon: CalendarDays },
  { label: 'Users', href: '/users', icon: Users },
  { label: 'Contact Directory', href: '/contact-directory', icon: BookUser },
  { label: 'Archives', href: '/archives', icon: Archive },
  { label: 'Affiliated Apps', href: '/affiliated-apps', icon: LayoutGrid },
  { label: 'Screen Projector', href: '/screen-projector', icon: Projector },
  { label: 'Drone Stream', href: '/drone-stream', icon: Drone },
  { label: 'Hazard Map', href: '/hazard-map', icon: MapIcon },
];

export interface VerticalNavProps {
  user?: {
    name: string;
    role: string;
    division?: string;
    initials?: string;
    avatarUrl?: string | null;
    isOnline?: boolean;
  };
  items?: NavItemDef[];
  className?: string;
}

/**
 * VerticalNav Component
 * =====================
 * Floating, expandable Desktop SideNav and Vertical Mobile Drawer with Hamburger Toggle.
 * Dynamically filtered by Role-Based Access Control (RBAC) permissions.
 */
export function VerticalNav({
  user: propUser,
  items = defaultNavItems,
  className,
}: VerticalNavProps) {
  const pathname = usePathname();
  const [isHovered, setIsHovered] = useState(false);
  const [openMobilePathname, setOpenMobilePathname] = useState<string | null>(null);
  const isMobileOpen = openMobilePathname === pathname;
  const setIsMobileOpen = (open: boolean) =>
    setOpenMobilePathname(open ? pathname : null);
  const { profile, currentRole, signOut, canAccess } = useAuth();
  const { isEocActive, isPostDisaster } = useEoc();
  const { isDark, toggleTheme } = useTheme();
  const {
    isPushSupported,
    pushStatus,
    isPushActive,
    isSubscribingPush,
    togglePushNotifications,
  } = usePushNotifications();

  // Lock body scroll when mobile navigation drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  // Handle Escape key to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMobilePathname(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Dynamic user data from Supabase Auth profile
  const user = profile
    ? {
        name: profile.full_name,
        role:
          profile.position_title ||
          currentRole?.name ||
          (profile.role === 'admin'
            ? 'System Administrator'
            : 'Duty Officer'),
        division: profile.division,
        initials: profile.full_name
          ? profile.full_name
              .split(' ')
              .filter(Boolean)
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()
          : 'DO',
        avatarUrl: profile.avatar_url,
        isOnline: true,
      }
    : propUser || {
        name: 'Duty Officer',
        role: 'Operations',
        division: 'Provincial Disaster Risk Reduction Management Office',
        initials: 'DO',
        isOnline: true,
      };

  // Conditionally inject EOC Management right below Dashboard when EOC is open
  // (Stage 1: LIVE, Stage 2: POST; hidden once Stage 3: Fully Deactivated)
  const effectiveItems = React.useMemo(() => {
    if (!isEocActive) return items;
    if (items.some((item) => item.href === '/eoc-management')) return items;
    const eocItem: NavItemDef = {
      label: 'EOC Management',
      href: '/eoc-management',
      icon: Siren,
      badge: isPostDisaster ? 'POST' : 'LIVE',
    };
    return items.length > 0 ? [items[0], eocItem, ...items.slice(1)] : [eocItem];
  }, [items, isEocActive, isPostDisaster]);

  // Filter navigation items by active officer's clearance (RBAC)
  const accessibleItems = effectiveItems.filter(
    (item) => canAccess(item.label) || canAccess(item.href)
  );

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DESKTOP FLOATING EXPANDABLE SIDEBAR (Visible on lg+ screens) */}
      {/* ========================================================================= */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={twMerge(
          'fixed left-4 top-4 bottom-4 z-40 hidden lg:flex flex-col justify-between',
          'bg-white border border-[#E2E8F0] rounded-2xl shadow-lg shadow-slate-200/50 py-6 px-3',
          'transition-all duration-300 ease-in-out select-none',
          isHovered ? 'w-64 shadow-xl' : 'w-20',
          className
        )}
      >
        {/* Top Section: User Profile Card (Fixed) */}
        <div className="shrink-0 mb-4">
          <Link
            href="/profile"
            className="flex items-center px-1.5 cursor-pointer group"
          >
            {/* Avatar Circle */}
            <div className="w-11 h-11 rounded-full bg-[#004AC6] text-white shrink-0 flex items-center justify-center font-bold text-sm shadow-sm border border-[#004AC6]/10 group-hover:scale-105 transition-transform overflow-hidden">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.initials || user.name.slice(0, 2).toUpperCase()
              )}
            </div>

            {/* Expanded User Details */}
            <div
              className={twMerge(
                'flex flex-col ml-3 overflow-hidden transition-all duration-300',
                isHovered ? 'opacity-100 max-w-[170px]' : 'opacity-0 max-w-0 pointer-events-none'
              )}
            >
              <span className="text-sm font-bold text-[#1E293B] group-hover:text-[#004AC6] transition-colors truncate">
                {user.name}
              </span>
              <span className="text-[11px] font-medium text-[#505F76] truncate">
                {user.role}
              </span>
              {user.division && (
                <span className="text-[10px] text-[#757680] truncate">
                  {user.division}
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* Middle Section: Navigation Links List (Scrollable when reaching max height) */}
        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col gap-1.5 pr-0.5 custom-scrollbar py-1">
          {accessibleItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || (pathname?.startsWith(item.href + '/') ?? false);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={twMerge(
                  'group relative flex items-center h-12 px-3.5 rounded-xl transition-all duration-200 cursor-pointer shrink-0',
                  isActive
                    ? 'bg-[#004AC6]/10 text-[#004AC6] font-semibold'
                    : 'text-[#505F76] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                )}
              >
                <div className="flex items-center justify-center w-5 shrink-0">
                  <Icon
                    className={twMerge(
                      'w-5 h-5 transition-colors',
                      isActive ? 'text-[#004AC6]' : 'text-[#757680] group-hover:text-[#1E293B]'
                    )}
                  />
                </div>

                <span
                  className={twMerge(
                    'text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-300',
                    isHovered
                      ? 'opacity-100 ml-3 max-w-[150px]'
                      : 'opacity-0 ml-0 max-w-0 pointer-events-none'
                  )}
                >
                  {item.label}
                </span>

                {item.badge !== undefined && isHovered && (
                  <span
                    className={twMerge(
                      'ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full text-white',
                      item.badge === 'POST'
                        ? 'bg-amber-500'
                        : item.badge === 'LIVE'
                        ? 'bg-rose-600'
                        : 'bg-[#004AC6]'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section: Sign Out & Dark Mode Preferences (Fixed) */}
        <div className="shrink-0 pt-4 mt-2 border-t border-[#E2E8F0] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center h-12 px-3.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors group cursor-pointer text-left"
          >
            <div className="flex items-center justify-center w-5 shrink-0">
              <LogOut className="w-5 h-5 text-rose-600 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <span
              className={twMerge(
                'text-sm font-semibold whitespace-nowrap overflow-hidden transition-all duration-300',
                isHovered ? 'opacity-100 ml-3 max-w-[150px]' : 'opacity-0 ml-0 max-w-0 pointer-events-none'
              )}
            >
              Sign out
            </span>
          </button>

          {/* Push Notification Preference Toggle */}
          {isPushSupported && (
            <PushAlertsToggleRow
              isExpanded={isHovered}
              isCollapsible={true}
              pushStatus={pushStatus}
              isPushActive={isPushActive}
              isSubscribingPush={isSubscribingPush}
              onToggle={togglePushNotifications}
            />
          )}

          {/* Dark Mode Preference Toggle (Below Sign Out) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-full flex items-center h-12 px-3.5 rounded-xl bg-transparent text-[#505F76] hover:bg-[#F8FAFC] hover:text-[#1E293B] transition-all duration-200 group cursor-pointer text-left"
          >
            <div className="flex items-center justify-center w-5 shrink-0">
              {isDark ? (
                <Moon className="w-5 h-5 text-blue-400 group-hover:-rotate-12 transition-transform" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500 group-hover:rotate-45 transition-transform" />
              )}
            </div>
            <div
              className={twMerge(
                'flex items-center justify-between flex-1 overflow-hidden transition-all duration-300',
                isHovered ? 'opacity-100 ml-3 max-w-[170px]' : 'opacity-0 ml-0 max-w-0 pointer-events-none'
              )}
            >
              <span className="text-sm font-medium whitespace-nowrap">
                Dark mode
              </span>
              <div
                className={twMerge(
                  'w-9 h-5 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0',
                  isDark ? 'bg-[#2563EB] justify-end' : 'bg-slate-200 justify-start'
                )}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-xs transition-transform" />
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. MOBILE HAMBURGER BUTTON (Visible on screens < lg when drawer is closed) */}
      {/* ========================================================================= */}
      {!isMobileOpen && (
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open Navigation Menu"
          aria-expanded={false}
          className={twMerge(
            'fixed top-3 left-3 sm:left-4 z-40 lg:hidden flex items-center justify-center',
            'w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] shadow-sm',
            'text-[#1E293B] hover:text-[#004AC6] hover:bg-slate-50 active:scale-95 transition-all cursor-pointer'
          )}
        >
          <Menu className="w-5 h-5 text-[#1E293B]" />
        </button>
      )}

      {/* ========================================================================= */}
      {/* 3. MOBILE BACKDROP OVERLAY */}
      {/* ========================================================================= */}
      <div
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
        className={twMerge(
          'fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs transition-opacity duration-300 lg:hidden',
          isMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
      />

      {/* ========================================================================= */}
      {/* 4. MOBILE VERTICAL EXPANDABLE DRAWER (Visible on screens < lg) */}
      {/* ========================================================================= */}
      <aside
        aria-label="Mobile Navigation"
        className={twMerge(
          'fixed top-0 bottom-0 left-0 z-50 w-72 sm:w-80 bg-white border-r border-[#E2E8F0] shadow-2xl',
          'flex flex-col justify-between py-4 px-4 transition-transform duration-300 ease-in-out lg:hidden select-none',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Top Section: Close Button & User Profile Card */}
        <div className="flex flex-col flex-1 min-h-0">
          {/* Top Control Bar: Clean Close Button following navbar layout */}
          <div className="flex items-center justify-end pb-3 mb-2">
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              aria-label="Close Navigation Menu"
              className={twMerge(
                'w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] shadow-sm flex items-center justify-center',
                'text-[#1E293B] hover:text-[#004AC6] hover:bg-slate-50 active:scale-95 transition-all cursor-pointer'
              )}
            >
              <X className="w-5 h-5 text-[#1E293B]" />
            </button>
          </div>

          {/* User Profile Card */}
          <Link
            href="/profile"
            onClick={() => setIsMobileOpen(false)}
            className="flex items-center gap-3 p-2.5 mb-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all group cursor-pointer"
          >
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-full bg-[#004AC6] text-white flex items-center justify-center font-bold text-xs shadow-sm overflow-hidden">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user.initials || user.name.slice(0, 2).toUpperCase()
                )}
              </div>
              {user.isOnline && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#16A34A] border-2 border-white rounded-full shadow-xs" />
              )}
            </div>

            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold text-[#1E293B] group-hover:text-[#004AC6] transition-colors truncate">
                {user.name}
              </span>
              <span className="text-[11px] font-medium text-[#505F76] truncate">
                {user.role}
              </span>
              {user.division && (
                <span className="text-[10px] text-[#757680] truncate">
                  {user.division}
                </span>
              )}
            </div>

            <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#004AC6] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>

          {/* Section Label */}
          <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider px-2 mb-2 block">
            Navigation Menu
          </span>

          {/* Navigation Links (Scrollable for infinite scalability as features grow) */}
          <nav className="flex flex-col gap-1.5 overflow-y-auto min-h-0 flex-1 pr-1 custom-scrollbar">
            {accessibleItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || (pathname?.startsWith(item.href + '/') ?? false);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={twMerge(
                    'flex items-center h-12 px-3.5 rounded-xl transition-all duration-200 cursor-pointer shrink-0',
                    isActive
                      ? 'bg-[#004AC6]/10 text-[#004AC6] font-semibold shadow-2xs'
                      : 'text-[#505F76] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                  )}
                >
                  <div className="flex items-center justify-center w-5 shrink-0">
                    <Icon
                      className={twMerge(
                        'w-5 h-5 transition-colors',
                        isActive ? 'text-[#004AC6]' : 'text-[#757680]'
                      )}
                    />
                  </div>

                  <span className="text-sm font-medium ml-3 truncate flex-1">
                    {item.label}
                  </span>

                  {item.badge !== undefined && (
                    <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#004AC6] text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Sign Out & Dark Mode Preferences */}
        <div className="pt-4 mt-2 border-t border-[#E2E8F0] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsMobileOpen(false);
              signOut();
            }}
            className="w-full flex items-center h-12 px-3.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors group cursor-pointer text-left"
          >
            <div className="flex items-center justify-center w-5 shrink-0">
              <LogOut className="w-5 h-5 text-rose-600 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <span className="text-sm font-semibold ml-3">
              Sign out
            </span>
          </button>

          {/* Push Notification Preference Toggle */}
          {isPushSupported && (
            <PushAlertsToggleRow
              isExpanded={true}
              isCollapsible={false}
              pushStatus={pushStatus}
              isPushActive={isPushActive}
              isSubscribingPush={isSubscribingPush}
              onToggle={togglePushNotifications}
            />
          )}

          {/* Dark Mode Preference Toggle (Below Sign Out) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-full flex items-center h-12 px-3.5 rounded-xl bg-transparent text-[#505F76] hover:bg-[#F8FAFC] hover:text-[#1E293B] transition-all duration-200 group cursor-pointer text-left"
          >
            <div className="flex items-center justify-center w-5 shrink-0">
              {isDark ? (
                <Moon className="w-5 h-5 text-blue-400 group-hover:-rotate-12 transition-transform" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500 group-hover:rotate-45 transition-transform" />
              )}
            </div>
            <div className="flex items-center justify-between flex-1 ml-3">
              <span className="text-sm font-medium whitespace-nowrap">
                Dark mode
              </span>
              <div
                className={twMerge(
                  'w-9 h-5 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0',
                  isDark ? 'bg-[#2563EB] justify-end' : 'bg-slate-200 justify-start'
                )}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-xs transition-transform" />
              </div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
}

interface PushAlertsToggleRowProps {
  isExpanded: boolean;
  isCollapsible?: boolean;
  pushStatus: NotificationPermission;
  isPushActive: boolean;
  isSubscribingPush: boolean;
  onToggle: () => void;
}

function PushAlertsToggleRow({
  isExpanded,
  isCollapsible = true,
  pushStatus,
  isPushActive,
  isSubscribingPush,
  onToggle,
}: PushAlertsToggleRowProps) {
  const isDenied = pushStatus === 'denied';
  const title = isDenied
    ? 'Notifications blocked in browser settings'
    : isPushActive
    ? 'Notification Alert is ON. Click to turn OFF.'
    : 'Notification Alert is OFF. Click to turn ON.';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isPushActive}
      aria-label={isPushActive ? 'Turn off notification alert' : 'Turn on notification alert'}
      disabled={isSubscribingPush}
      onClick={onToggle}
      title={title}
      className={twMerge(
        'w-full flex items-center h-12 px-3.5 rounded-xl bg-transparent transition-all duration-200 group text-left',
        isDenied
          ? 'text-rose-600 hover:bg-rose-50 cursor-not-allowed'
          : isSubscribingPush
          ? 'text-[#505F76] hover:bg-[#F8FAFC] cursor-wait'
          : isPushActive
          ? 'text-emerald-700 hover:bg-emerald-50 cursor-pointer'
          : 'text-[#505F76] hover:bg-[#F8FAFC] hover:text-[#1E293B] cursor-pointer'
      )}
    >
      <div className="flex items-center justify-center w-5 shrink-0">
        {isSubscribingPush ? (
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
        ) : isPushActive ? (
          <BellRing className="w-5 h-5 text-emerald-600" />
        ) : isDenied ? (
          <BellOff className="w-5 h-5 text-rose-500" />
        ) : (
          <Bell className="w-5 h-5 text-[#757680] group-hover:text-[#1E293B] transition-colors" />
        )}
      </div>

      <div
        className={twMerge(
          'flex items-center justify-between flex-1 transition-all duration-300',
          isCollapsible
            ? isExpanded
              ? 'opacity-100 ml-3 max-w-[170px] overflow-hidden'
              : 'opacity-0 ml-0 max-w-0 overflow-hidden pointer-events-none'
            : 'ml-3'
        )}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium whitespace-nowrap">
            Notification Alert
          </span>
          {isDenied && (
            <span className="text-[10px] font-semibold text-rose-500 leading-tight">
              Blocked in browser
            </span>
          )}
        </div>

        <div
          className={twMerge(
            'w-9 h-5 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0',
            isDenied
              ? 'bg-slate-200 opacity-50 justify-start'
              : isPushActive
              ? 'bg-emerald-500 justify-end'
              : 'bg-slate-200 justify-start'
          )}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow-xs transition-transform" />
        </div>
      </div>
    </button>
  );
}

export default VerticalNav;
