'use client';

import React from 'react';
import { BarChart3, Coffee, Folder, UserCheck, UserX, Users } from 'lucide-react';
import { SummaryCard } from '@/components/card';
import type { ShiftSummaryMetrics } from './types';

export interface DashboardSummarySectionProps {
  todayLogsCount: number;
  yesterdayLogsCount: number;
  logsChangeStr: string;
  logsChangeType: 'positive' | 'negative' | 'neutral';
  totalFilesCount: number;
  totalStorageStr: string;
  totalUsersCount: number;
  shiftSummary: ShiftSummaryMetrics;
}

const LOGS_ICON = <BarChart3 className="w-6 h-6" />;
const FILES_ICON = <Folder className="w-6 h-6" />;
const USERS_ICON = <Users className="w-6 h-6" />;
const PRESENT_ICON = <UserCheck className="w-5 h-5 text-emerald-600" />;
const ABSENT_ICON = <UserX className="w-5 h-5 text-rose-600" />;
const REST_ICON = <Coffee className="w-5 h-5 text-amber-600" />;

export const DashboardSummarySection = React.memo(function DashboardSummarySection({
  todayLogsCount,
  yesterdayLogsCount,
  logsChangeStr,
  logsChangeType,
  totalFilesCount,
  totalStorageStr,
  totalUsersCount,
  shiftSummary,
}: DashboardSummarySectionProps) {
  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <SummaryCard
          title="Today's Logs"
          value={todayLogsCount.toLocaleString()}
          change={logsChangeStr}
          changeType={logsChangeType}
          ambientColor="bg-[#004AC6]/5"
          iconBg="bg-[#004AC6]/10 text-[#004AC6] border border-[#004AC6]/15"
          icon={LOGS_ICON}
          subtitle={
            yesterdayLogsCount > 0
              ? `${yesterdayLogsCount} logs logged yesterday`
              : 'Live shift incident entries'
          }
        />

        <SummaryCard
          title="Total Files"
          value={totalFilesCount.toLocaleString()}
          change={totalStorageStr}
          changeType="neutral"
          ambientColor="bg-[#505F76]/5"
          iconBg="bg-slate-100 text-[#505F76] border border-slate-200"
          icon={FILES_ICON}
          subtitle="Encrypted PDF & DOCX archives"
        />

        <SummaryCard
          title="Total Users"
          value={totalUsersCount.toLocaleString()}
          ambientColor="bg-[#943700]/5"
          iconBg="bg-slate-100 text-[#505F76] border border-slate-200"
          icon={USERS_ICON}
          subtitle="Registered emergency personnel"
        />
      </section>

      {/* Shift & Duty Roster Summary Row (mirrored from /shifts) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <SummaryCard
          title="Present Right Now"
          value={`${shiftSummary.presentOfficersCount} Officers`}
          subtitle={
            shiftSummary.liveShiftName
              ? `${shiftSummary.liveShiftName} Active`
              : 'No Active Shift'
          }
          icon={PRESENT_ICON}
          iconBg="bg-emerald-50 text-emerald-600"
          ambientColor="bg-emerald-500/5"
          change={shiftSummary.presentOfficersCount > 0 ? 'On Duty' : 'None'}
          changeType={shiftSummary.presentOfficersCount > 0 ? 'positive' : 'neutral'}
        />

        <SummaryCard
          title="Absent Personnel"
          value={`${shiftSummary.absentOfficersCount} Officers`}
          subtitle="Scheduled Not Checked In"
          icon={ABSENT_ICON}
          iconBg="bg-rose-50 text-rose-600"
          ambientColor="bg-rose-500/5"
          change={shiftSummary.absentOfficersCount > 0 ? 'Absent' : 'Zero Absent'}
          changeType={shiftSummary.absentOfficersCount > 0 ? 'negative' : 'positive'}
        />

        <SummaryCard
          title="Rest Day Personnel"
          value={`${shiftSummary.restDayOfficersCount} Officers`}
          subtitle="Scheduled Off-Duty Today"
          icon={REST_ICON}
          iconBg="bg-amber-50 text-amber-600"
          ambientColor="bg-amber-500/5"
          change={shiftSummary.restDayOfficersCount > 0 ? 'Rest Day' : 'None'}
          changeType="neutral"
        />
      </section>
    </div>
  );
});
