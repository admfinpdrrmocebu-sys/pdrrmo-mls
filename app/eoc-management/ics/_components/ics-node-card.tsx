'use client';

import React, { createContext, useContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Eye, MoreVertical, Plus, Trash2 } from 'lucide-react';
import type { IcsNodeTier, IcsPersonCard } from '@/app/eoc-management/_components/ics-types';

const EMPTY_HIGHLIGHT_SET: ReadonlySet<string> = new Set();
export const IcsHighlightedCardsContext =
  createContext<ReadonlySet<string>>(EMPTY_HIGHLIGHT_SET);

export interface ActiveCardMenuState {
  card: IcsPersonCard;
  branchPath: string;
  top: number;
  left: number;
}

interface IcsNodeCardProps {
  card: IcsPersonCard;
  branchPath: string;
  isEditMode: boolean;
  isDark: boolean;
  isMenuOpen: boolean;
  isHighlighted?: boolean;
  onOpenMenu: (
    e: React.MouseEvent<HTMLButtonElement>,
    card: IcsPersonCard,
    branchPath: string
  ) => void;
  onViewCard: (card: IcsPersonCard, branchPath: string) => void;
  onAssignVacant?: () => void;
}

function getAvatarClasses(tier: IcsNodeTier, isDark: boolean): string {
  switch (tier) {
    case 'root':
      return isDark
        ? 'bg-[#004AC6] text-white ring-[#0F172A]'
        : 'bg-[#003594] text-white ring-white';
    case 'command':
      return isDark
        ? 'bg-[#004AC6] text-white ring-[#0F172A]'
        : 'bg-[#004ac6] text-white ring-white';
    case 'lead':
      return isDark
        ? 'bg-[#004AC6]/30 text-sky-300 ring-[#0F172A]'
        : 'bg-[#dbe1ff] text-[#003594] ring-white';
    case 'secondary':
    case 'staff':
      return isDark
        ? 'bg-slate-800 text-sky-200 ring-[#0F172A]'
        : 'bg-[#d4e3ff] text-[#0c1c30] ring-white';
    case 'member':
    default:
      return isDark
        ? 'bg-slate-800 text-slate-200 ring-[#0F172A]'
        : 'bg-[#e7e7f2] text-[#191b23] ring-white';
  }
}

function getRoleTitleClasses(tier: IcsNodeTier, isDark: boolean): string {
  if (tier === 'root' || tier === 'command' || tier === 'lead') {
    return isDark
      ? 'text-sky-400 font-medium'
      : 'text-[#003594] font-medium';
  }
  return isDark
    ? 'text-slate-400 font-medium'
    : 'text-[#505f76] font-medium';
}

export function IcsNodeCard({
  card,
  branchPath,
  isEditMode,
  isDark,
  isMenuOpen,
  isHighlighted = false,
  onOpenMenu,
  onViewCard,
  onAssignVacant,
}: IcsNodeCardProps) {
  const highlightedIds = useContext(IcsHighlightedCardsContext);
  const highlighted = isHighlighted || highlightedIds.has(card.id);
  const widthClass = card.width ?? 'w-48';
  const compact = Boolean(card.compactAvatar);

  // Vacant slot presentation
  if (card.isVacant) {
    return (
      <div
        data-no-pan="true"
        className={`relative rounded-2xl border-2 border-dashed px-3.5 py-4 ${widthClass} text-center transition-colors ${
          isDark
            ? 'bg-[#0F172A]/60 border-slate-700 text-slate-300'
            : 'bg-white/70 border-[#c3c6d6] text-[#434654]'
        }`}
      >
        {isEditMode && (
          <button
            type="button"
            onClick={(e) => onOpenMenu(e, card, branchPath)}
            aria-label={`Actions for ${card.roleTitle || 'Vacant Slot'}`}
            className={`absolute top-1.5 right-1.5 p-1 rounded-full transition-colors cursor-pointer ${
              isMenuOpen
                ? isDark
                  ? 'bg-slate-700 text-white'
                  : 'bg-[#e7e7f2] text-[#191b23]'
                : isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : 'text-[#434654] hover:bg-[#e7e7f2] hover:text-[#191b23]'
            }`}
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        )}

        {card.roleTitle && (
          <div
            className={`text-xs font-semibold ${
              isDark ? 'text-slate-300' : 'text-[#434654]'
            }`}
          >
            {card.roleTitle}
          </div>
        )}
        <div
          className={`text-[11px] mt-0.5 ${
            isDark ? 'text-slate-500' : 'text-[#737685]'
          }`}
        >
          Vacant
        </div>

        {isEditMode && onAssignVacant && (
          <button
            type="button"
            onClick={onAssignVacant}
            className={`mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#004AC6]/25 text-sky-300 hover:bg-[#004AC6]/40'
                : 'bg-[#dbe1ff] text-[#003594] hover:bg-[#c8d4ff]'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>Assign</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      data-no-pan="true"
      data-ics-card-id={card.id}
      onClick={() => {
        if (!isEditMode) {
          onViewCard(card, branchPath);
        }
      }}
      className={`relative rounded-2xl border shadow-xs text-center transition-all ${widthClass} ${
        compact ? 'px-3.5 pt-6 pb-2.5' : 'px-4 pt-7 pb-3'
      } ${!isEditMode ? 'cursor-pointer hover:shadow-md' : ''} ${
        highlighted
          ? isDark
            ? 'bg-[#0F172A] border-amber-400 ring-4 ring-amber-400/30 shadow-lg'
            : 'bg-amber-50/60 border-amber-500 ring-4 ring-amber-400/30 shadow-lg'
          : card.highlightBorder
          ? isDark
            ? 'bg-[#0F172A] border-[#004AC6]/60'
            : 'bg-white border-[#b4c5ff]'
          : isDark
          ? 'bg-[#0F172A] border-[#1E293B]'
          : 'bg-white border-[#e2e8f0]'
      }`}
    >
      {/* Top Floating Avatar / Initials */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 rounded-full ring-2 flex items-center justify-center font-semibold shadow-2xs overflow-hidden ${
          compact
            ? '-top-4 w-8 h-8 text-[11px]'
            : '-top-5 w-10 h-10 text-xs'
        } ${getAvatarClasses(card.tier, isDark)}`}
      >
        {card.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.avatarUrl}
            alt={card.name || card.roleTitle || 'Officer'}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{card.initials}</span>
        )}
      </div>

      {/* Edit Mode 3-Dots Action Trigger */}
      {isEditMode && (
        <button
          type="button"
          onClick={(e) => onOpenMenu(e, card, branchPath)}
          aria-label={`Options for ${card.name || card.roleTitle}`}
          className={`absolute top-1.5 right-1.5 p-1 rounded-full transition-colors cursor-pointer ${
            isMenuOpen
              ? isDark
                ? 'bg-slate-700 text-white'
                : 'bg-[#e7e7f2] text-[#191b23]'
              : isDark
              ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
              : 'text-[#434654] hover:bg-[#f3f3fd] hover:text-[#191b23]'
          }`}
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Role Title */}
      {card.roleTitle && (
        <div
          className={`text-[11px] leading-tight ${
            card.tier === 'root' ? 'uppercase tracking-wider' : ''
          } ${getRoleTitleClasses(card.tier, isDark)}`}
        >
          {card.roleTitle}
        </div>
      )}

      {/* Optional Subtitle (e.g. "(Fund Donors)") */}
      {card.subtitle && (
        <div
          className={`text-[11px] leading-tight mt-0.5 ${
            isDark ? 'text-slate-400' : 'text-[#434654]'
          }`}
        >
          {card.subtitle}
        </div>
      )}

      {/* Person Name */}
      {card.name && (
        <div
          className={`text-sm leading-snug break-words ${
            card.roleTitle || card.subtitle ? 'mt-0.5' : ''
          } ${
            card.tier === 'member' ? 'font-medium' : 'font-semibold'
          } ${isDark ? 'text-slate-100' : 'text-[#191b23]'}`}
        >
          {card.name}
        </div>
      )}
    </div>
  );
}

interface BranchPillProps {
  label: string;
  variant?: 'primary' | 'outline';
  isEditMode: boolean;
  isDark: boolean;
  addTitle?: string;
  onAdd?: () => void;
}

/**
 * Default Branch Pill (e.g. IMT, EOC, RDANA, Planning Team, SAR Team 1/2)
 * Displays an integrated `+` button directly on the default branch in Edit Mode.
 */
export function IcsBranchPill({
  label,
  variant = 'primary',
  isEditMode,
  isDark,
  addTitle,
  onAdd,
}: BranchPillProps) {
  if (variant === 'outline') {
    return (
      <div
        data-no-pan="true"
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium shadow-2xs ${
          isDark
            ? 'bg-[#0F172A] border-[#1E293B] text-sky-300'
            : 'bg-white border-[#e2e8f0] text-[#003594]'
        }`}
      >
        <span>{label}</span>
        {isEditMode && onAdd && (
          <button
            type="button"
            onClick={onAdd}
            title={addTitle || `Add under ${label}`}
            aria-label={addTitle || `Add under ${label}`}
            className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#004AC6] text-white hover:bg-sky-500'
                : 'bg-[#004ac6] text-white hover:bg-[#003594]'
            }`}
          >
            <Plus className="w-3 h-3 stroke-[2.5]" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      data-no-pan="true"
      className={`inline-flex items-center gap-2 px-5 py-1.5 rounded-full text-xs font-semibold shadow-xs ${
        isDark
          ? 'bg-[#004AC6] text-white'
          : 'bg-[#003594] text-white'
      }`}
    >
      <span>{label}</span>
      {isEditMode && onAdd && (
        <button
          type="button"
          onClick={onAdd}
          title={addTitle || `Add to ${label} branch`}
          aria-label={addTitle || `Add to ${label} branch`}
          className="w-5 h-5 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center transition-colors cursor-pointer -mr-1.5"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      )}
    </div>
  );
}

interface BranchAddTriggerProps {
  label?: string;
  title: string;
  isDark: boolean;
  onClick: () => void;
}

/**
 * Compact `+` button rendered on sub-branches and column tails in Edit Mode.
 */
export function BranchAddTrigger({
  label,
  title,
  isDark,
  onClick,
}: BranchAddTriggerProps) {
  return (
    <button
      type="button"
      data-no-pan="true"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center gap-1 rounded-full border transition-all active:scale-95 cursor-pointer shadow-2xs ${
        label ? 'px-2.5 py-1 text-[11px] font-semibold' : 'w-6 h-6'
      } ${
        isDark
          ? 'bg-[#0F172A] border-[#004AC6]/60 text-sky-300 hover:bg-[#004AC6] hover:text-white'
          : 'bg-white border-[#b4c5ff] text-[#003594] hover:bg-[#004ac6] hover:text-white'
      }`}
    >
      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
      {label && <span>{label}</span>}
    </button>
  );
}

interface IcsCardActionMenuProps {
  menuState: ActiveCardMenuState | null;
  isDark: boolean;
  onClose: () => void;
  onView: (card: IcsPersonCard, branchPath: string) => void;
  onRemove: (cardId: string) => void;
}

export function IcsCardActionMenu({
  menuState,
  isDark,
  onClose,
  onView,
  onRemove,
}: IcsCardActionMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuState) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleDismiss = () => onClose();

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [menuState, onClose]);

  if (!menuState || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      style={{ top: menuState.top, left: menuState.left, width: 148 }}
      className={`fixed z-[9990] rounded-2xl border shadow-xl py-1.5 text-left ${
        isDark
          ? 'bg-[#0F172A] border-[#1E293B] text-slate-200'
          : 'bg-white border-[#e2e8f0] text-[#191b23]'
      }`}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          const { card, branchPath } = menuState;
          onClose();
          onView(card, branchPath);
        }}
        className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
          isDark ? 'hover:bg-slate-800' : 'hover:bg-[#f3f3fd]'
        }`}
      >
        <Eye className="w-3.5 h-3.5" />
        <span>View</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          const targetId = menuState.card.id;
          onClose();
          onRemove(targetId);
        }}
        className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
          isDark
            ? 'text-rose-400 hover:bg-rose-500/15'
            : 'text-[#ba1a1a] hover:bg-[#ffdad6]/40'
        }`}
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Remove</span>
      </button>
    </div>,
    document.body
  );
}
