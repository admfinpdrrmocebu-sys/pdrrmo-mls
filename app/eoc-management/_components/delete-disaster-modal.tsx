'use client';

import React, { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getAlertBadgeClasses,
  getStatusBadgeClasses,
  type EocRecord,
} from './types';

export interface DeleteDisasterModalProps {
  record: EocRecord | null;
  isDark: boolean;
  onClose: () => void;
  onConfirm: (disasterId: string) => void;
}

export function DeleteDisasterModal({
  record,
  isDark,
  onClose,
  onConfirm,
}: DeleteDisasterModalProps) {
  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  return (
    <AnimatePresence>
      {record && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deleteDisasterModalTitle"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#191b23]/40 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={`relative z-10 w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
                : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            {/* Header */}
            <div
              className={`px-6 py-5 border-b flex items-center justify-between gap-4 ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isDark
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'bg-[#ffdad6]/80 text-[#ba1a1a]'
                  }`}
                >
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="deleteDisasterModalTitle"
                    className="text-lg font-semibold tracking-tight truncate"
                  >
                    Delete Disaster
                  </h2>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  >
                    Confirm removal from EOC Management
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Delete Disaster confirmation modal"
                className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'bg-[#0B1220] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 flex flex-col gap-4">
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-[#434654]'
                }`}
              >
                Are you sure you want to delete this disaster record? Its ICS chart
                snapshot and local EOC entry will be permanently removed from this
                browser session.
              </p>

              <div
                className={`rounded-2xl border p-4 flex flex-col gap-2 ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`text-xs font-mono font-semibold ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  >
                    {record.disasterCode || record.id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getStatusBadgeClasses(
                        record.status,
                        isDark
                      )}`}
                    >
                      {record.status}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getAlertBadgeClasses(
                        record.alertCode,
                        isDark
                      )}`}
                    >
                      {record.alertCode}
                    </span>
                  </div>
                </div>
                <div className="text-sm font-semibold">{record.codeName}</div>
                <div
                  className={`text-xs ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  {record.type}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              className={`px-6 py-4 border-t flex items-center justify-end gap-3 ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]'
                  : 'border-[#e2e8f0] bg-white'
              }`}
            >
              <button
                type="button"
                onClick={onClose}
                className={`px-5 py-2.5 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                    : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(record.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Disaster</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
