import { format } from 'date-fns';

export type DashboardTimeRange = 'Last 24 Hours' | 'Last 7 Days' | 'Last 30 Days';

export interface ShiftSummaryMetrics {
  presentOfficersCount: number;
  absentOfficersCount: number;
  restDayOfficersCount: number;
  liveShiftName: string | null;
}

export interface ActiveRollCallInfo {
  id: string;
  conductor_name: string;
  conductor_role?: string;
  conductor_avatar?: string | null;
  session_time?: string | null;
  frequency?: string | null;
  present_count: number;
  total_stations: number;
  started_at: string;
  status: 'in_progress' | 'inactive';
}

export interface ActiveShiftInfo {
  id: string;
  shift_label: string;
  lead_officer_name: string;
  lead_officer_role?: string;
  lead_officer_avatar?: string | null;
  started_at: string;
  start_time?: string;
  status: 'active' | 'inactive';
}

export interface ShiftLogRow {
  id: string;
  title: string;
  report_type_name: string;
  log_date: string;
  log_time: string;
  created_at: string;
}

export interface RollCallSessionRow {
  id: string;
  session_date: string;
  session_time: string;
  present_count: number;
  absent_count: number;
  exempted_count: number;
  total_stations: number;
  created_at: string;
}

export interface ReportTypeRow {
  id: string;
  name: string;
  code: string;
  color: string;
}

export interface DistributionItem {
  name: string;
  value: number;
  color: string;
  count: number;
}

export interface ActivityTrendPoint {
  time: string;
  logs: number;
}

export interface RollCallAttendancePoint {
  day: string;
  date: string;
  attendance: number;
  stations: number;
}

export const DEFAULT_COLORS = [
  '#004AC6',
  '#60A5FA',
  '#505F76',
  '#E11D48',
  '#D97706',
  '#059669',
  '#7C3AED',
  '#943700',
  '#CBD5E1',
];

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = parseFloat((bytes / Math.pow(k, i)).toFixed(1));
  return `${val} ${sizes[i] || 'MB'}`;
}

export function parseLogHour(logTime: string, createdAt: string): number {
  if (logTime) {
    const clean = logTime.replace(/H$/i, '').trim();
    if (clean.includes(':')) {
      const h = parseInt(clean.split(':')[0], 10);
      if (!isNaN(h)) return h;
    }
    if (clean.length === 4) {
      const h = parseInt(clean.slice(0, 2), 10);
      if (!isNaN(h)) return h;
    }
  }
  if (createdAt) {
    const d = new Date(createdAt);
    if (!isNaN(d.getTime())) {
      return d.getHours();
    }
  }
  return 12;
}

export function getInitials(name: string): string {
  if (!name) return 'MO';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function formatShiftStartTime(startedAt?: string | null, startTime?: string | null): string {
  if (startedAt) {
    try {
      const d = new Date(startedAt);
      if (!isNaN(d.getTime())) {
        return format(d, 'h:mm a');
      }
    } catch {
      // Ignore format error
    }
  }
  if (startTime) {
    const cleaned = startTime.replace(/H$/i, '').trim();
    if (cleaned.includes(':')) {
      const [h, m] = cleaned.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        const dummy = new Date();
        dummy.setHours(h, m, 0, 0);
        return format(dummy, 'h:mm a');
      }
    }
    return startTime;
  }
  return 'Recently';
}

function parseScheduleTimeParts(
  timeStr?: string | null
): { hours: number; minutes: number } | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (isNaN(hours) || isNaN(minutes) || minutes < 0 || minutes > 59) return null;
  if (!meridiem && hours === 24 && minutes === 0) return { hours: 0, minutes: 0 };
  if (meridiem === 'PM' && hours < 12) hours += 12;
  else if (meridiem === 'AM' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23) return null;
  return { hours, minutes };
}

export function getLiveShiftSchedule<
  T extends { id: string; name: string; start_time?: string | null; end_time?: string | null },
>(schedules: T[], now: Date = new Date()): T | null {
  if (!schedules || schedules.length === 0) return null;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (const s of schedules) {
    const startParts = parseScheduleTimeParts(s.start_time);
    const endParts = parseScheduleTimeParts(s.end_time);
    if (!startParts || !endParts) continue;
    const startM = startParts.hours * 60 + startParts.minutes;
    const endM = endParts.hours * 60 + endParts.minutes;

    if (startM < endM) {
      if (currentMinutes >= startM && currentMinutes < endM) return s;
    } else if (startM > endM) {
      if (currentMinutes >= startM || currentMinutes < endM) return s;
    } else {
      return s;
    }
  }

  return schedules[0] ?? null;
}
