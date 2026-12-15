'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardCheck, Siren } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useEoc } from '@/lib/eoc/eoc-context';
import { useTheme } from '@/lib/theme';
import { EocLifecycleProgress } from '@/components/eoc/eoc-lifecycle-progress';

export interface EocProgressBannerProps {
  /** When rendered inside /eoc-management, omits navigation action buttons. */
  isOnEocManagement?: boolean;
}

export const EocProgressBanner = React.memo(function EocProgressBanner({
  isOnEocManagement = false,
}: EocProgressBannerProps) {
  const { activeEoc, eocStage, isEocActive } = useEoc();
  const { canAccess, canWrite } = useAuth();
  const { isDark } = useTheme();

  const canOpenEocManagement =
    !isOnEocManagement && isEocActive && canAccess('EOC Management');
  const canManageSettings = !isOnEocManagement && canWrite('Settings');

  return (
    <div
      className={`w-full rounded-2xl sm:rounded-[1.75rem] border p-4 sm:p-5 shadow-sm transition-all hover:shadow-md ${
        isDark
          ? 'bg-[#0F172A] border-[#1E293B]'
          : 'bg-white border-[#E2E8F0]'
      }`}
    >
      {/* Top Row: Command Summary + Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              eocStage === 'active'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : eocStage === 'post_disaster'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : isDark
                ? 'bg-slate-800 text-slate-400'
                : 'bg-slate-100 text-[#505F76]'
            }`}
          >
            {eocStage === 'post_disaster' ? (
              <ClipboardCheck className="w-5 h-5" />
            ) : (
              <Siren className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className={`text-sm sm:text-base font-bold truncate ${
                  isDark ? 'text-white' : 'text-[#1E293B]'
                }`}
              >
                Emergency Operation Command (EOC)
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  eocStage === 'active'
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                    : eocStage === 'post_disaster'
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                    : isDark
                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                    : 'bg-slate-100 text-[#505F76] border-slate-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    eocStage === 'active'
                      ? 'bg-rose-500 animate-pulse'
                      : eocStage === 'post_disaster'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                  }`}
                />
                {eocStage === 'active'
                  ? 'Stage 1 · Active'
                  : eocStage === 'post_disaster'
                  ? 'Stage 2 · Post-Disaster'
                  : 'Standby'}
              </span>
            </div>
            <p
              className={`text-xs mt-0.5 truncate ${
                isDark ? 'text-slate-400' : 'text-[#505F76]'
              }`}
            >
              {isEocActive && activeEoc
                ? `${activeEoc.disaster_type} • Activated by ${activeEoc.activated_by_name} (${activeEoc.activated_date} · ${activeEoc.activated_time})`
                : 'No active Emergency Operation Command • Ready for activation'}
            </p>
          </div>
        </div>

        {!isOnEocManagement && (
          <div className="flex items-center gap-2 shrink-0 justify-end">
            {canOpenEocManagement && (
              <Link
                href="/eoc-management"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#004AC6] hover:bg-[#003594] text-white text-xs font-bold transition-colors shadow-2xs"
              >
                <span>Open EOC Management</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            {!canOpenEocManagement && canManageSettings && (
              <Link
                href="/settings/eoc-activation"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] hover:bg-slate-100'
                }`}
              >
                <span>EOC Controls</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* EOC 3-Stage Progress Bar */}
      <EocLifecycleProgress eocStage={eocStage} isDark={isDark} hideNavbarStatus />
    </div>
  );
});
