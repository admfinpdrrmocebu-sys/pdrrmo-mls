'use client';

import React, { useEffect } from 'react';
import { CheckCircle2, ClipboardCheck, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RDANA_FORM_META,
  type RdanaFormNumber,
} from '../../_components/rdana-types';

export interface ConfirmRdanaSubmitModalProps {
  isOpen: boolean;
  isEditing: boolean;
  isSaving?: boolean;
  formNumber: RdanaFormNumber;
  operationName: string;
  locationLabel: string;
  filledCount: number;
  totalCount: number;
  isDark: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmRdanaSubmitModal({
  isOpen,
  isEditing,
  isSaving = false,
  formNumber,
  operationName,
  locationLabel,
  filledCount,
  totalCount,
  isDark,
  onClose,
  onConfirm,
}: ConfirmRdanaSubmitModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const formMeta = RDANA_FORM_META[formNumber];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmRdanaSubmitTitle"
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
                      ? 'bg-[#004AC6]/25 text-sky-300'
                      : 'bg-[#e7eeff] text-[#003594]'
                  }`}
                >
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="confirmRdanaSubmitTitle"
                    className="text-lg font-semibold tracking-tight truncate"
                  >
                    {isEditing ? 'Save RDANA Form?' : 'Submit RDANA Form?'}
                  </h2>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  >
                    {formMeta.title} • Confirmation required
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close confirmation modal"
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
                {isEditing
                  ? 'Are you sure you want to save these updates to the RDANA form? All recorded field assessments will overwrite the previous entry.'
                  : 'Are you sure you want to submit this RDANA form? Once confirmed, it will be saved as Submitted under RDANA Management.'}
              </p>

              <div
                className={`rounded-2xl border p-4 flex flex-col gap-2 ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">
                    {operationName || formMeta.title}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                      isDark
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {filledCount}/{totalCount} Required
                  </span>
                </div>
                <div
                  className={`text-xs ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  {locationLabel || formMeta.subtitle}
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
                disabled={isSaving}
                onClick={onClose}
                className={`px-5 py-2.5 rounded-full border text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                    : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#003594] hover:bg-[#004ac6] disabled:opacity-60 text-white text-sm font-semibold transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {isSaving
                    ? 'Saving...'
                    : isEditing
                    ? 'Confirm & Save'
                    : 'Confirm & Submit'}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
