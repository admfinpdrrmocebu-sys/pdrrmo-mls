'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import type { EocLiveStage } from '@/lib/eoc/eoc-context';

interface EocLifecycleProgressProps {
  eocStage: EocLiveStage;
  isDark: boolean;
  /** Omits the "Navbar LIVE / POST / Hidden" hints from milestone descriptions. */
  hideNavbarStatus?: boolean;
}

export const EocLifecycleProgress = React.memo(function EocLifecycleProgress({
  eocStage,
  isDark,
  hideNavbarStatus = false,
}: EocLifecycleProgressProps) {
  return (
    <div
      className={`mt-5 pt-4 border-t space-y-3 ${
        isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span
          className={`font-bold uppercase tracking-wider text-[11px] ${
            isDark ? 'text-slate-400' : 'text-[#64748B]'
          }`}
        >
          EOC Lifecycle Progress
        </span>
        <span
          className={`font-extrabold tabular-nums ${
            eocStage === 'active'
              ? 'text-rose-500'
              : eocStage === 'post_disaster'
              ? 'text-amber-500'
              : isDark
              ? 'text-slate-400'
              : 'text-[#64748B]'
          }`}
        >
          {eocStage === 'active'
            ? 'Stage 1 of 3 · 33%'
            : eocStage === 'post_disaster'
            ? 'Stage 2 of 3 · 67%'
            : 'Standby · 0%'}
        </span>
      </div>

      {/* Continuous Horizontal Progress Track */}
      <div
        role="progressbar"
        aria-label="EOC Activation Stage Progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          eocStage === 'active' ? 33 : eocStage === 'post_disaster' ? 67 : 0
        }
        className={`w-full h-2.5 rounded-full overflow-hidden ${
          isDark ? 'bg-slate-800' : 'bg-slate-200/80'
        }`}
      >
        <motion.div
          initial={false}
          animate={{
            width:
              eocStage === 'active'
                ? '33.3333%'
                : eocStage === 'post_disaster'
                ? '66.6667%'
                : '0%',
          }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className={`h-full rounded-full ${
            eocStage === 'post_disaster'
              ? 'bg-gradient-to-r from-rose-500 to-amber-500'
              : 'bg-gradient-to-r from-rose-500 to-rose-600'
          }`}
        />
      </div>

      {/* Milestone Stage Labels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Stage 1 Milestone */}
        <div className="flex items-center gap-2.5">
          <span
            className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
              eocStage === 'active'
                ? 'bg-rose-600 text-white shadow-xs'
                : eocStage === 'post_disaster'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-slate-800 text-slate-500'
                : 'bg-slate-200 text-[#64748B]'
            }`}
          >
            {eocStage === 'post_disaster' ? <Check className="w-3.5 h-3.5" /> : '1'}
          </span>
          <div className="min-w-0">
            <p
              className={`text-xs font-bold truncate ${
                eocStage === 'active'
                  ? isDark
                    ? 'text-white'
                    : 'text-[#1E293B]'
                  : eocStage === 'post_disaster'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : isDark
                  ? 'text-slate-400'
                  : 'text-[#64748B]'
              }`}
            >
              Activated
            </p>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-500' : 'text-[#94A3B8]'
              }`}
            >
              {hideNavbarStatus ? 'Live Response' : 'Live Response · Navbar LIVE'}
            </p>
          </div>
        </div>

        {/* Stage 2 Milestone */}
        <div className="flex items-center gap-2.5">
          <span
            className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
              eocStage === 'post_disaster'
                ? 'bg-amber-500 text-white shadow-xs'
                : isDark
                ? 'bg-slate-800 text-slate-500'
                : 'bg-slate-200 text-[#64748B]'
            }`}
          >
            2
          </span>
          <div className="min-w-0">
            <p
              className={`text-xs font-bold truncate ${
                eocStage === 'post_disaster'
                  ? isDark
                    ? 'text-amber-300'
                    : 'text-amber-700'
                  : isDark
                  ? 'text-slate-400'
                  : 'text-[#64748B]'
              }`}
            >
              Ended · Post-Disaster
            </p>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-500' : 'text-[#94A3B8]'
              }`}
            >
              {hideNavbarStatus
                ? 'RDANA & Data Open'
                : 'RDANA & Data Open · Navbar POST'}
            </p>
          </div>
        </div>

        {/* Stage 3 Milestone */}
        <div className="flex items-center gap-2.5">
          <span
            className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
              eocStage === 'standby'
                ? isDark
                  ? 'bg-slate-700 text-slate-200'
                  : 'bg-slate-600 text-white'
                : isDark
                ? 'bg-slate-800 text-slate-500'
                : 'bg-slate-200 text-[#64748B]'
            }`}
          >
            3
          </span>
          <div className="min-w-0">
            <p
              className={`text-xs font-bold truncate ${
                eocStage === 'standby'
                  ? isDark
                    ? 'text-slate-200'
                    : 'text-[#1E293B]'
                  : isDark
                  ? 'text-slate-400'
                  : 'text-[#64748B]'
              }`}
            >
              Fully Deactivated
            </p>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-500' : 'text-[#94A3B8]'
              }`}
            >
              {hideNavbarStatus ? 'Closed' : 'Closed & Navbar Hidden'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});
