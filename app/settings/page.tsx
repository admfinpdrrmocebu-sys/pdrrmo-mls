'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Terminal,
  ChevronRight,
  CalendarDays,
  Compass,
  LayoutGrid,
  Database,
  Search,
  Siren,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppLayoutShell } from '@/components/nav-route';
import { useAuth } from '@/lib/auth';
import { useEoc } from '@/lib/eoc/eoc-context';
import { useTheme } from '@/lib/theme';
import { ViewOnlyNotice } from '@/components/auth';

export default function SettingsPage() {
  const { canWrite } = useAuth();
  const { eocStage } = useEoc();
  const { isDark } = useTheme();
  const canManageAffiliatedApps = canWrite('Affiliated Apps');

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const settingsModules = useMemo(
    () => [
      {
        id: 'eoc-activation',
        title: 'Emergency Operation Command (EOC) Activation',
        description:
          'Manage EOC lifecycle stages (Active, Post-Disaster / RDANA, Fully Deactivated), notify personnel via announcements, and control EOC Management visibility.',
        icon: Siren,
        iconBadgeClass:
          eocStage === 'post_disaster'
            ? 'bg-amber-200 text-amber-900'
            : 'bg-rose-200 text-rose-900',
        href: '/settings/eoc-activation',
        liveBadge:
          eocStage === 'active'
            ? 'ACTIVE'
            : eocStage === 'post_disaster'
            ? 'POST-DISASTER'
            : undefined,
        liveBadgeVariant: eocStage === 'post_disaster' ? 'amber' : 'rose',
      },
      {
        id: 'access-control',
        title: 'User Role Based Access Control',
        description: 'Manage permissions, user groups, and security policies.',
        icon: ShieldCheck,
        iconBadgeClass: 'bg-sky-200 text-sky-900',
        href: '/settings/access',
      },
      {
        id: 'area-seeding',
        title: 'Area Seeding and Roll Call',
        description: 'Configure regional data seeding and roll call monitoring statuses.',
        icon: MapPin,
        iconBadgeClass: 'bg-emerald-200 text-emerald-900',
        href: '/settings/areas',
      },
      {
        id: 'report-types',
        title: 'Report Types',
        description: 'Define system log report classifications and advisory categories.',
        icon: Terminal,
        iconBadgeClass: 'bg-violet-200 text-violet-900',
        href: '/settings/logs',
      },
      {
        id: 'shift-schedules',
        title: 'Shift Schedule Calendar',
        description:
          'View operational shift rotations, officer duty rosters, and station staffing schedules.',
        icon: CalendarDays,
        iconBadgeClass: 'bg-teal-200 text-teal-900',
        href: '/settings/shifts',
      },
      {
        id: 'geofencing',
        title: 'Station GeoFencing Security',
        description:
          'Configure operational boundary coordinates and circle coverage area for duty check-in validation.',
        icon: Compass,
        iconBadgeClass: 'bg-indigo-200 text-indigo-900',
        href: '/settings/geofence',
      },
      {
        id: 'affiliated-apps',
        title: 'Affiliated PDRRMO Web Apps',
        description:
          'Register related operational web apps, auto-snap live link previews as pictures, and publish to the Affiliated Apps directory.',
        icon: LayoutGrid,
        iconBadgeClass: 'bg-blue-200 text-blue-900',
        href: canManageAffiliatedApps ? '/settings/affiliated-apps' : '/affiliated-apps',
      },
      {
        id: 'database-optimization',
        title: 'Database Optimization & Retention',
        description:
          'Monitor 500 MB DB & 1 GB Storage free-tier quotas, configure per-module retention windows, and run scheduled or manual data cleanup.',
        icon: Database,
        iconBadgeClass: 'bg-amber-200 text-amber-900',
        href: '/settings/database',
      },
    ],
    [canManageAffiliatedApps, eocStage]
  );

  const filteredModules = useMemo(() => {
    if (!debouncedQuery) return settingsModules;
    return settingsModules.filter(
      (item) =>
        item.title.toLowerCase().includes(debouncedQuery) ||
        item.description.toLowerCase().includes(debouncedQuery)
    );
  }, [settingsModules, debouncedQuery]);

  return (
    <AppLayoutShell
      title="Settings"
      subtitle="System Configuration & Administrative Controls"
    >
      <div className="w-full space-y-6 pb-8">
        {/* 1. HEADER SECTION */}
        <div className="w-full">
          <h2
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-[#1E293B]'
            }`}
          >
            Settings
          </h2>
          <p
            className={`text-sm sm:text-base mt-1 font-medium ${
              isDark ? 'text-slate-400' : 'text-[#505F76]'
            }`}
          >
            Configure system-wide parameters, user roles, telemetry areas, and administrative controls.
          </p>
        </div>

        {/* View-Only Banner */}
        <ViewOnlyNotice
          screen="Settings"
          message="Administrative system configurations and permission controls are presented in read-only audit mode."
        />

        {/* 2. DEBOUNCED SEARCH BAR ABOVE CARD */}
        <div className="w-full lg:w-max relative">
          <Search
            className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${
              isDark ? 'text-slate-400' : 'text-[#64748B]'
            }`}
          />
          <input
            type="text"
            size={38}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings by name or description..."
            aria-label="Search settings"
            className={`w-full lg:w-max rounded-full py-3 pl-11 pr-10 text-sm border shadow-2xs transition-all focus:outline-none focus:ring-2 focus:ring-[#004AC6]/20 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6]'
                : 'bg-white border-[#E2E8F0] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#004AC6]'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDebouncedQuery('');
              }}
              aria-label="Clear search"
              className={`absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors cursor-pointer ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 3. PILL SETTINGS NAVIGATION LIST (FULL WIDTH) */}
        <div
          className={`w-full rounded-3xl sm:rounded-[2rem] border p-2 sm:p-3 shadow-xs space-y-1 ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#E2E8F0]'
          }`}
        >
          {filteredModules.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <div className="mx-auto w-11 h-11 rounded-full bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <p
                className={`text-sm font-bold ${
                  isDark ? 'text-slate-200' : 'text-[#1E293B]'
                }`}
              >
                No settings modules found
              </p>
              <p
                className={`text-xs ${
                  isDark ? 'text-slate-400' : 'text-[#64748B]'
                }`}
              >
                {`No settings matched "${debouncedQuery}".`}
              </p>
            </div>
          ) : (
            filteredModules.map((item, idx) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.04 }}
                >
                  <Link
                    href={item.href}
                    className={`group w-full flex items-center gap-3.5 sm:gap-4 px-3.5 py-3 sm:px-5 sm:py-3.5 rounded-2xl sm:rounded-full transition-colors ${
                      isDark
                        ? 'hover:bg-slate-800/80 active:bg-slate-800'
                        : 'hover:bg-[#F1F5F9] active:bg-slate-200/70'
                    }`}
                  >
                    {/* Pastel Circular Icon Badge */}
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.iconBadgeClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    {/* Title & Description (maximizes horizontal space) */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={`text-sm sm:text-base font-bold leading-snug transition-colors ${
                            isDark
                              ? 'text-slate-100 group-hover:text-white'
                              : 'text-[#1E293B] group-hover:text-[#004AC6]'
                          }`}
                        >
                          {item.title}
                        </h3>
                        {'liveBadge' in item && item.liveBadge && (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                              'liveBadgeVariant' in item &&
                              item.liveBadgeVariant === 'amber'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                'liveBadgeVariant' in item &&
                                item.liveBadgeVariant === 'amber'
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500 animate-pulse'
                              }`}
                            />
                            {item.liveBadge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed mt-0.5 ${
                          isDark ? 'text-slate-400' : 'text-[#505F76]'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>

                    {/* Chevron Action Button */}
                    <span
                      aria-hidden="true"
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border transition-all duration-200 ${
                        isDark
                          ? 'border-slate-700/80 bg-slate-900/70 text-slate-400 group-hover:bg-[#004AC6] group-hover:border-[#004AC6] group-hover:text-white group-hover:translate-x-0.5'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#505F76] group-hover:bg-[#004AC6] group-hover:border-[#004AC6] group-hover:text-white group-hover:translate-x-0.5'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </Link>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </AppLayoutShell>
  );
}
