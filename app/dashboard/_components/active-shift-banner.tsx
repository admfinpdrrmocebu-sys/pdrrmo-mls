'use client';

import React from 'react';
import { Clock, Radio } from 'lucide-react';
import {
  formatShiftStartTime,
  getInitials,
  type ActiveRollCallInfo,
  type ActiveShiftInfo,
} from './types';

export interface ActiveShiftBannerProps {
  activeShift: ActiveShiftInfo | null;
  activeRollCall: ActiveRollCallInfo | null;
}

export const ActiveShiftBanner = React.memo(function ActiveShiftBanner({
  activeShift,
  activeRollCall,
}: ActiveShiftBannerProps) {
  const isShiftActive = Boolean(activeShift && activeShift.status === 'active');
  const isRollCallActive = Boolean(
    activeRollCall && activeRollCall.status === 'in_progress'
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* 1. Shift Logs Status Card */}
      {isShiftActive && activeShift ? (
        <div className="w-full bg-white rounded-2xl sm:rounded-[1.75rem] border border-[#E2E8F0] p-4 sm:p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative w-12 h-12 rounded-full bg-slate-100 border border-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                {activeShift.lead_officer_avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeShift.lead_officer_avatar}
                    alt={activeShift.lead_officer_name || 'Lead Officer'}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#004AC6] text-white flex items-center justify-center font-bold text-xs sm:text-sm">
                    {getInitials(activeShift.lead_officer_name || 'Lead Officer')}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold text-[#1E293B] truncate">
                    {activeShift.lead_officer_name || 'Lead Officer'}
                  </h2>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#004AC6]/10 text-[#004AC6] border border-[#004AC6]/15 shrink-0">
                    {activeShift.lead_officer_role || 'Monitoring Officer'}
                  </span>
                </div>
                <p className="text-xs text-[#505F76] mt-0.5 font-medium truncate">
                  Started shift logs •{' '}
                  <strong className="text-[#1E293B]">
                    {activeShift.shift_label || 'Current Shift'}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center shrink-0 justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-700">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  <span>
                    Started at{' '}
                    {formatShiftStartTime(activeShift.started_at, activeShift.start_time)}
                  </span>
                </div>
                <span className="text-[10px] text-[#757680] block font-medium">
                  Live Log Session
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full bg-white rounded-2xl sm:rounded-[1.75rem] border border-[#E2E8F0] p-4 sm:p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-400 shadow-2xs">
                <Clock className="w-5 h-5 text-slate-500" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">
                  No Shift In Progress
                </h2>
                <p className="text-xs text-[#505F76] mt-0.5 font-medium">
                  Logs have not been started • Standby mode
                </p>
              </div>
            </div>

            <div className="flex items-center shrink-0 justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-[#1E293B]">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Logs Inactive</span>
                </div>
                <span className="text-[10px] text-[#757680] block font-medium">
                  Standby / Awaiting Shift
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Roll Call Status Card */}
      {isRollCallActive && activeRollCall ? (
        <div className="w-full bg-white rounded-2xl sm:rounded-[1.75rem] border border-[#E2E8F0] p-4 sm:p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative w-12 h-12 rounded-full bg-slate-100 border border-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                {activeRollCall.conductor_avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeRollCall.conductor_avatar}
                    alt={activeRollCall.conductor_name || 'Net Controller'}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-xs sm:text-sm">
                    {getInitials(activeRollCall.conductor_name || 'Net Controller')}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold text-[#1E293B] truncate">
                    {activeRollCall.conductor_name || 'Net Controller'}
                  </h2>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80 shrink-0">
                    {activeRollCall.conductor_role || 'Net Controller'}
                  </span>
                </div>
                <p className="text-xs text-[#505F76] mt-0.5 font-medium truncate">
                  Roll call in progress •{' '}
                  <strong className="text-[#1E293B]">
                    {activeRollCall.present_count}/{activeRollCall.total_stations} Present
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center shrink-0 justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-700">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  <span>
                    Started at{' '}
                    {formatShiftStartTime(
                      activeRollCall.started_at,
                      activeRollCall.session_time
                    )}
                  </span>
                </div>
                <span className="text-[10px] text-[#757680] block font-medium">
                  Live VHF Roll Call
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full bg-white rounded-2xl sm:rounded-[1.75rem] border border-[#E2E8F0] p-4 sm:p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-400 shadow-2xs">
                <Radio className="w-5 h-5 text-slate-500" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">
                  No Roll Call In Progress
                </h2>
                <p className="text-xs text-[#505F76] mt-0.5 font-medium">
                  Radio net check has not started • Standby mode
                </p>
              </div>
            </div>

            <div className="flex items-center shrink-0 justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-[#1E293B]">
                  <Radio className="w-3.5 h-3.5 text-slate-400" />
                  <span>Roll Call Inactive</span>
                </div>
                <span className="text-[10px] text-[#757680] block font-medium">
                  Standby / Awaiting Net Call
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
