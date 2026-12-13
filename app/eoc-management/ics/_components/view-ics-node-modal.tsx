'use client';

import React, { useEffect } from 'react';
import {
  Building2,
  GitFork,
  Mail,
  PenLine,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { IcsPersonCard } from '@/app/eoc-management/_components/ics-types';

export interface ViewIcsNodeState {
  card: IcsPersonCard;
  branchPath: string;
}

interface ViewIcsNodeModalProps {
  viewState: ViewIcsNodeState | null;
  isEditMode: boolean;
  isDark: boolean;
  onClose: () => void;
  onRemove: (cardId: string) => void;
}

export function ViewIcsNodeModal({
  viewState,
  isEditMode,
  isDark,
  onClose,
  onRemove,
}: ViewIcsNodeModalProps) {
  useEffect(() => {
    if (!viewState) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewState, onClose]);

  return (
    <AnimatePresence>
      {viewState && (
        <div
          className="fixed inset-0 z-[9988] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="viewIcsNodeTitle"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#191b23]/35 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={`relative z-10 w-full max-w-md rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
                : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            {/* Header */}
            <div
              className={`px-6 py-4 border-b flex items-center justify-between ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <h2
                id="viewIcsNodeTitle"
                className="text-lg font-semibold tracking-tight"
              >
                ICS Personnel Details
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details modal"
                className={`p-2 rounded-full border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#0B1220] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 flex flex-col gap-4">
              <div
                className={`rounded-2xl border p-5 flex flex-col items-center text-center gap-3 ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold overflow-hidden shadow-xs ${
                    isDark
                      ? 'bg-[#004AC6] text-white'
                      : 'bg-[#003594] text-white'
                  }`}
                >
                  {viewState.card.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={viewState.card.avatarUrl}
                      alt={viewState.card.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{viewState.card.initials}</span>
                  )}
                </div>

                <div>
                  {viewState.card.roleTitle && (
                    <div
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        isDark ? 'text-sky-400' : 'text-[#003594]'
                      }`}
                    >
                      {viewState.card.roleTitle}
                    </div>
                  )}
                  <div className="text-lg font-bold mt-0.5">
                    {viewState.card.name || viewState.card.roleTitle || 'Vacant'}
                  </div>
                  {viewState.card.subtitle && (
                    <div
                      className={`text-xs mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      {viewState.card.subtitle}
                    </div>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                    viewState.card.userId
                      ? isDark
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isDark
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-[#e7eeff] text-[#003594]'
                  }`}
                >
                  {viewState.card.userId ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>MLS Registered User</span>
                    </>
                  ) : (
                    <>
                      <PenLine className="w-3.5 h-3.5" />
                      <span>
                        {viewState.card.isManual
                          ? 'Manual Entry'
                          : 'ICS Roster Assignment'}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {/* Assignment Metadata Card */}
              <div
                className={`rounded-2xl border p-4 flex flex-col gap-3 text-sm ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <GitFork
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isDark ? 'text-sky-400' : 'text-[#004ac6]'
                    }`}
                  />
                  <div className="flex flex-col">
                    <span
                      className={`text-[11px] font-medium ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      Assigned Branch
                    </span>
                    <span className="font-semibold">{viewState.branchPath}</span>
                  </div>
                </div>

                {viewState.card.division && (
                  <div className="flex items-start gap-2.5">
                    <Building2
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    />
                    <div className="flex flex-col">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Division / Unit
                      </span>
                      <span>{viewState.card.division}</span>
                    </div>
                  </div>
                )}

                {viewState.card.email && (
                  <div className="flex items-start gap-2.5">
                    <Mail
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    />
                    <div className="flex flex-col">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Email
                      </span>
                      <span>{viewState.card.email}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div
              className={`px-6 py-4 border-t flex items-center justify-between gap-3 ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]'
                  : 'border-[#e2e8f0] bg-white'
              }`}
            >
              {isEditMode && !viewState.card.isVacant ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = viewState.card.id;
                    onClose();
                    onRemove(id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                      : 'bg-[#ffdad6]/70 text-[#93000a] hover:bg-[#ffdad6]'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={onClose}
                className={`px-5 py-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                    : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
