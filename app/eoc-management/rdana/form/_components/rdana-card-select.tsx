'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface RdanaSelectOption {
  value: string;
  label: string;
}

export interface RdanaCardSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: readonly RdanaSelectOption[];
  placeholder?: string;
  isDark: boolean;
  disabled?: boolean;
  size?: 'default' | 'compact' | 'pill-sm';
  minMenuWidth?: number;
  hasError?: boolean;
  onChange: (value: string) => void;
}

export function RdanaCardSelect({
  id,
  ariaLabel,
  value,
  options,
  placeholder = 'Select an option',
  isDark,
  disabled = false,
  size = 'default',
  minMenuWidth,
  hasError = false,
  onChange,
}: RdanaCardSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  } | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const viewportW = window.innerWidth;
      const spaceBelow = viewportH - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const desiredMaxH = 272;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
      const availableH = Math.max(
        130,
        Math.min(desiredMaxH, openUp ? spaceAbove : spaceBelow)
      );
      const targetWidth = Math.max(rect.width, minMenuWidth ?? rect.width);
      const width = Math.min(targetWidth, viewportW - 24);
      const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;

      setCoords({ top, left, width, maxHeight: availableH, openUp });
    };

    updatePosition();

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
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
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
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
  }, [isOpen, minMenuWidth]);

  const sizeClasses =
    size === 'pill-sm'
      ? 'px-3.5 py-1.5 text-xs font-medium'
      : size === 'compact'
      ? 'px-3 py-1.5 text-sm'
      : 'px-4 py-2.5 text-sm';

  const triggerThemeClasses = isDark
    ? isOpen
      ? 'bg-slate-900 border-[#004AC6] ring-2 ring-[#004AC6]/25 text-slate-100'
      : 'bg-slate-900 border-slate-700 hover:border-slate-600 text-slate-100'
    : isOpen
    ? size === 'pill-sm'
      ? 'bg-white border-[#003594] ring-2 ring-[#003594]/15 text-[#191b23]'
      : 'bg-white border-[#003594] ring-2 ring-[#003594]/15 text-[#191b23]'
    : size === 'pill-sm'
    ? 'bg-[#f8fafc] border-[#e2e8f0] hover:bg-white hover:border-[#cbd5e1] text-[#191b23]'
    : 'bg-white border-[#e2e8f0] hover:border-[#cbd5e1] text-[#191b23]';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full rounded-full border text-left flex items-center justify-between gap-2 outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${triggerThemeClasses} ${
          hasError ? 'border-rose-500' : ''
        }`}
      >
        <span
          className={`truncate ${
            !selectedOption
              ? isDark
                ? 'text-slate-500'
                : 'text-[#434654]/70'
              : ''
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          } ${isDark ? 'text-slate-400' : 'text-[#434654]'}`}
        />
      </button>

      {isOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel ?? placeholder}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className={`z-[9995] rounded-2xl border p-1.5 overflow-y-auto shadow-xl ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            <div className="flex flex-col gap-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'bg-[#004AC6]/25 text-sky-300 font-medium'
                          : 'bg-[#e7eeff] text-[#003594] font-medium'
                        : isDark
                        ? 'text-slate-200 hover:bg-slate-800/80'
                        : 'text-[#191b23] hover:bg-[#f3f3fd]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          isDark ? 'text-sky-300' : 'text-[#003594]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
