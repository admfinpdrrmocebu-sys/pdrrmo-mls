import type { IcsChartData } from './ics-types';

export type EocStatus = 'Ongoing' | 'Completed';
export type EocAlertCode = 'Code Red' | 'Code Blue' | 'Code White';

export interface EocRecord {
  id: string;
  disasterCode: string;
  eocActivationId?: string | null;
  codeName: string;
  type: string;
  status: EocStatus;
  alertCode: EocAlertCode;
  activatedAt: string;
  updatedAt: string;
  activatedBy: string;
  icsChart?: IcsChartData;
}

export const INITIAL_EOC_RECORDS: readonly EocRecord[] = [];

export function getStatusBadgeClasses(status: EocStatus, isDark: boolean): string {
  if (status === 'Ongoing') {
    return isDark
      ? 'bg-[#004AC6]/25 text-sky-300 border border-[#004AC6]/40'
      : 'bg-[#dbe1ff] text-[#003ea8]';
  }
  return isDark
    ? 'bg-slate-800 text-slate-300 border border-slate-700'
    : 'bg-[#d4e3ff]/70 text-[#39485e]';
}

export function getAlertBadgeClasses(alertCode: EocAlertCode, isDark: boolean): string {
  if (alertCode === 'Code Red') {
    return isDark
      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
      : 'bg-[#ffdad6] text-[#93000a]';
  }
  if (alertCode === 'Code Blue') {
    return isDark
      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/35'
      : 'bg-[#d4e3ff] text-[#00174b]';
  }
  return isDark
    ? 'bg-slate-800 text-slate-300 border border-slate-700'
    : 'bg-[#e2e2ec] text-[#191b23]';
}

export function generateNextDisasterId(records: readonly EocRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const r of records) {
    const source = r.disasterCode || r.id;
    const match = source.match(/DIS-\d{4}-(\d+)/i);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `DIS-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function formatIsoEocTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = MONTH_ABBR[d.getMonth()] ?? '';
  const day = String(d.getDate()).padStart(2, '0');
  const year = d.getFullYear();
  const hours24 = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${month} ${day}, ${year} · ${String(hours12).padStart(2, '0')}:${mins} ${period}`;
}

export function generateNextCodePrefix(records: readonly EocRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const r of records) {
    const match = r.codeName.match(/EOC-\d{4}-(\d+)/i);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `EOC-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
}

const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatEocDateTime(dateValue: string, timeValue: string): string {
  if (!dateValue) return '—';
  const [yStr, mStr, dStr] = dateValue.split('-');
  const year = Number.parseInt(yStr ?? '', 10);
  const monthIdx = Number.parseInt(mStr ?? '', 10) - 1;
  const day = Number.parseInt(dStr ?? '', 10);

  if (Number.isNaN(year) || Number.isNaN(monthIdx) || Number.isNaN(day) || !MONTH_ABBR[monthIdx]) {
    return `${dateValue}${timeValue ? ` · ${timeValue}` : ''}`;
  }

  const formattedDate = `${MONTH_ABBR[monthIdx]} ${String(day).padStart(2, '0')}, ${year}`;
  if (!timeValue) return formattedDate;

  const [hStr, minStr] = timeValue.split(':');
  const hours24 = Number.parseInt(hStr ?? '', 10);
  const mins = Number.parseInt(minStr ?? '', 10);
  if (Number.isNaN(hours24) || Number.isNaN(mins)) {
    return `${formattedDate} · ${timeValue}`;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const formattedTime = `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
  return `${formattedDate} · ${formattedTime}`;
}

export function getCurrentLocalDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalTimeInput(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
