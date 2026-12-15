'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { format, isValid } from 'date-fns';
import { CalendarDays, Clock } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';

export interface RdanaDateTimePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  placeholder?: string;
  isDark: boolean;
  disabled?: boolean;
  hasError?: boolean;
  onChange: (value: string) => void;
}

function parseDateTimeLocal(raw: string): {
  date: Date | undefined;
  hours24: number;
  minutes: number;
} {
  if (!raw || !raw.includes('T')) {
    return { date: undefined, hours24: 8, minutes: 0 };
  }
  const [datePart, timePart] = raw.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = (timePart || '08:00').split(':').map(Number);
  if (!y || !m || !d) {
    return { date: undefined, hours24: 8, minutes: 0 };
  }
  const parsed = new Date(y, m - 1, d);
  if (!isValid(parsed)) {
    return { date: undefined, hours24: 8, minutes: 0 };
  }
  return {
    date: parsed,
    hours24: Number.isNaN(hh) ? 8 : Math.max(0, Math.min(23, hh)),
    minutes: Number.isNaN(mm) ? 0 : Math.max(0, Math.min(59, mm)),
  };
}

function formatDateTimeLocal(date: Date, hours24: number, minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(hours24)}:${pad(minutes)}`;
}

export function RdanaDateTimePicker({
  id,
  ariaLabel,
  value,
  placeholder = 'Select date and time',
  isDark,
  disabled = false,
  hasError = false,
  onChange,
}: RdanaDateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUp: boolean;
  } | null>(null);

  const { date: selectedDate, hours24, minutes } = useMemo(
    () => parseDateTimeLocal(value),
    [value]
  );

  const isPm = hours24 >= 12;
  const hour12 = hours24 % 12 || 12;

  const [hourDraft, setHourDraft] = useState<string | null>(null);
  const [minDraft, setMinDraft] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const viewportW = window.innerWidth;
      const spaceBelow = viewportH - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const estimatedHeight = 400;
      const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
      const width = Math.min(320, viewportW - 24);
      const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;

      setCoords({ top, left, width, openUp });
    };

    updatePosition();

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (
        popoverRef.current &&
        e.target instanceof Node &&
        popoverRef.current.contains(e.target)
      ) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen]);

  const commitDateTime = (nextDate: Date, nextHours24: number, nextMinutes: number) => {
    onChange(formatDateTimeLocal(nextDate, nextHours24, nextMinutes));
  };

  const handleSelectDay = (day: Date | undefined) => {
    if (!day) return;
    commitDateTime(day, hours24, minutes);
  };

  const togglePeriod = (nextPm: boolean) => {
    const baseDate = selectedDate ?? new Date();
    const nextHours24 = nextPm
      ? hour12 === 12
        ? 12
        : hour12 + 12
      : hour12 === 12
      ? 0
      : hour12;
    commitDateTime(baseDate, nextHours24, minutes);
  };

  const handleSetNow = () => {
    const now = new Date();
    commitDateTime(now, now.getHours(), now.getMinutes());
    setHourDraft(null);
    setMinDraft(null);
  };

  const displayLabel = useMemo(() => {
    if (!selectedDate) return '';
    const withTime = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      hours24,
      minutes
    );
    return `${format(withTime, 'MMM dd, yyyy')} • ${format(withTime, 'hh:mm a')}`;
  }, [selectedDate, hours24, minutes]);

  const timeBoxClass = `w-11 rounded-xl border px-2 py-1.5 text-center text-sm font-semibold tabular-nums outline-none transition-colors ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-[#004AC6]'
      : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23] focus:bg-white focus:border-[#003594]'
  }`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full rounded-full border px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
          isDark
            ? isOpen
              ? 'bg-slate-900 border-[#004AC6] ring-2 ring-[#004AC6]/25 text-slate-100'
              : 'bg-slate-900 border-slate-700 hover:border-slate-600 text-slate-100'
            : isOpen
            ? 'bg-white border-[#003594] ring-2 ring-[#003594]/15 text-[#191b23]'
            : 'bg-white border-[#e2e8f0] hover:border-[#cbd5e1] text-[#191b23]'
        } ${hasError ? 'border-rose-500' : ''}`}
      >
        <span
          className={`truncate ${
            !displayLabel
              ? isDark
                ? 'text-slate-500'
                : 'text-[#434654]/60'
              : ''
          }`}
        >
          {displayLabel || placeholder}
        </span>
        <CalendarDays
          className={`w-4 h-4 shrink-0 ${
            isDark ? 'text-slate-400' : 'text-[#434654]'
          }`}
        />
      </button>

      {isOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel ?? 'Date and time picker'}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className={`z-[9995] rounded-2xl border p-3 shadow-xl ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate ?? new Date()}
              onSelect={handleSelectDay}
              className="p-0"
              classNames={{
                month: 'space-y-3 w-full',
                caption_label: `text-sm font-semibold ${
                  isDark ? 'text-slate-100' : 'text-[#191b23]'
                }`,
                button_previous: `h-7 w-7 bg-transparent p-0 rounded-full border flex items-center justify-center transition-colors cursor-pointer pointer-events-auto ${
                  isDark
                    ? 'border-[#1E293B] text-slate-300 hover:bg-slate-800'
                    : 'border-[#e2e8f0] text-[#434654] hover:bg-[#f3f3fd]'
                }`,
                button_next: `h-7 w-7 bg-transparent p-0 rounded-full border flex items-center justify-center transition-colors cursor-pointer pointer-events-auto ${
                  isDark
                    ? 'border-[#1E293B] text-slate-300 hover:bg-slate-800'
                    : 'border-[#e2e8f0] text-[#434654] hover:bg-[#f3f3fd]'
                }`,
                weekday: `rounded-md w-9 font-semibold text-[11px] text-center uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-[#737685]'
                }`,
                weekdays: 'flex justify-between',
                week: 'flex w-full justify-between mt-1.5',
                day_button: `h-9 w-9 p-0 font-medium rounded-xl transition-all flex items-center justify-center cursor-pointer ${
                  isDark
                    ? 'text-slate-200 hover:bg-slate-800'
                    : 'text-[#191b23] hover:bg-[#e7eeff]'
                }`,
                selected:
                  'bg-[#004ac6] text-white hover:bg-[#004ac6] hover:text-white font-semibold rounded-xl shadow-xs',
                today: isDark
                  ? 'bg-slate-800 text-sky-300 font-semibold border border-[#004AC6]/40'
                  : 'bg-[#e7eeff] text-[#003594] font-semibold',
                outside: isDark
                  ? 'day-outside text-slate-600'
                  : 'day-outside text-[#cbd5e1]',
              }}
            />

            {/* Time Picker Bar */}
            <div
              className={`mt-3 pt-3 border-t flex flex-col gap-3 ${
                isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Clock
                    className={`w-4 h-4 ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <span
                    className={`text-xs font-semibold ${
                      isDark ? 'text-slate-300' : 'text-[#434654]'
                    }`}
                  >
                    Time
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Hour"
                    maxLength={2}
                    value={hourDraft ?? String(hour12).padStart(2, '0')}
                    onFocus={(e) => {
                      setHourDraft(String(hour12).padStart(2, '0'));
                      e.currentTarget.select();
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                      setHourDraft(digits);
                      if (digits === '') return;
                      const num = Math.max(1, Math.min(12, Number(digits)));
                      const next24 = isPm
                        ? num === 12
                          ? 12
                          : num + 12
                        : num === 12
                        ? 0
                        : num;
                      commitDateTime(selectedDate ?? new Date(), next24, minutes);
                    }}
                    onBlur={() => setHourDraft(null)}
                    className={timeBoxClass}
                  />
                  <span className="text-sm font-bold opacity-60">:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Minute"
                    maxLength={2}
                    value={minDraft ?? String(minutes).padStart(2, '0')}
                    onFocus={(e) => {
                      setMinDraft(String(minutes).padStart(2, '0'));
                      e.currentTarget.select();
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                      setMinDraft(digits);
                      if (digits === '') return;
                      const num = Math.max(0, Math.min(59, Number(digits)));
                      commitDateTime(selectedDate ?? new Date(), hours24, num);
                    }}
                    onBlur={() => setMinDraft(null)}
                    className={timeBoxClass}
                  />

                  <div
                    className={`inline-flex rounded-xl border p-0.5 ${
                      isDark
                        ? 'bg-slate-900 border-slate-700'
                        : 'bg-[#f3f3fd] border-[#e2e8f0]'
                    }`}
                  >
                    {(['AM', 'PM'] as const).map((period) => {
                      const active = period === 'PM' ? isPm : !isPm;
                      return (
                        <button
                          key={period}
                          type="button"
                          onClick={() => togglePeriod(period === 'PM')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#004ac6] text-white'
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-[#434654] hover:text-[#191b23]'
                          }`}
                        >
                          {period}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSetNow}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                    isDark
                      ? 'text-sky-300 hover:bg-slate-800'
                      : 'text-[#003594] hover:bg-[#e7eeff]'
                  }`}
                >
                  Now
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-1.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
