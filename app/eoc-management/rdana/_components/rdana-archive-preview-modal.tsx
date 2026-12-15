'use client';

import React, { useEffect } from 'react';
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { BuiltRdanaPdf } from './rdana-pdf';
import type { RdanaArchiveMeta } from './rdana-types';

export interface RdanaArchivePreviewModalProps {
  isOpen: boolean;
  pdf: BuiltRdanaPdf | null;
  disasterLabel: string;
  archive: RdanaArchiveMeta;
  canManage: boolean;
  isArchiving?: boolean;
  isDark: boolean;
  onClose: () => void;
  onConfirmArchive: () => void;
}

export function RdanaArchivePreviewModal({
  isOpen,
  pdf,
  disasterLabel,
  archive,
  canManage,
  isArchiving = false,
  isDark,
  onClose,
  onConfirmArchive,
}: RdanaArchivePreviewModalProps) {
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

  const isAlreadyArchived = archive.archived;

  return (
    <AnimatePresence>
      {isOpen && pdf && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-6 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rdanaArchivePreviewTitle"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#191b23]/55 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={`relative z-10 w-full max-w-5xl h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
                : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            {/* Header */}
            <div
              className={`px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isAlreadyArchived
                      ? isDark
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700'
                      : isDark
                      ? 'bg-[#004AC6]/25 text-sky-300'
                      : 'bg-[#e7eeff] text-[#003594]'
                  }`}
                >
                  {isAlreadyArchived ? (
                    <Lock className="w-5 h-5" />
                  ) : (
                    <Archive className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      id="rdanaArchivePreviewTitle"
                      className="text-base sm:text-lg font-semibold tracking-tight truncate"
                    >
                      {isAlreadyArchived
                        ? 'Archived RDANA PDF Preview'
                        : 'Preview & Save RDANA to Archive'}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isAlreadyArchived
                          ? isDark
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-emerald-50 text-emerald-700'
                          : isDark
                          ? 'bg-[#004AC6]/25 text-sky-300'
                          : 'bg-[#dbe1ff] text-[#003594]'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      Official Cebu PDRRMO PDF
                    </span>
                  </div>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  >
                    {disasterLabel} • {pdf.fileName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdf.blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                    isDark
                      ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-[#191b23] hover:bg-[#f3f3fd]'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close RDANA archive preview"
                  className={`p-2 rounded-full border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#0B1220] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Live PDF Embed Preview */}
            <div
              className={`flex-1 min-h-0 p-3 sm:p-4 ${
                isDark ? 'bg-[#080E1A]' : 'bg-slate-200/70'
              }`}
            >
              <div
                className={`w-full h-full rounded-2xl border overflow-hidden shadow-inner ${
                  isDark
                    ? 'border-[#1E293B] bg-slate-950'
                    : 'border-[#cbd5e1] bg-white'
                }`}
              >
                <iframe
                  src={pdf.blobUrl}
                  title="Official Province of Cebu PDRRMO RDANA PDF Preview"
                  className="w-full h-full border-0"
                />
              </div>
            </div>

            {/* Footer */}
            <div
              className={`px-6 py-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]'
                  : 'border-[#e2e8f0] bg-white'
              }`}
            >
              {isAlreadyArchived ? (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Archived on {archive.archivedAt ?? '—'}
                    {archive.archivedBy ? ` by ${archive.archivedBy}` : ''}. Editing is permanently locked.
                  </span>
                </div>
              ) : (
                <div
                  className={`flex items-center gap-2 text-xs font-medium ${
                    isDark ? 'text-amber-300' : 'text-amber-700'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    This RDANA file can only be archived once. Editing will be
                    disabled after archiving.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={onClose}
                  className={`px-5 py-2.5 rounded-full border text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    isDark
                      ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                      : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                  }`}
                >
                  {isAlreadyArchived ? 'Close' : 'Cancel'}
                </button>

                {!isAlreadyArchived && canManage && (
                  <button
                    type="button"
                    disabled={isArchiving}
                    onClick={onConfirmArchive}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] disabled:opacity-60 text-white text-sm font-semibold transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
                  >
                    {isArchiving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Archive className="w-4 h-4" />
                    )}
                    <span>
                      {isArchiving
                        ? 'Saving to Archive...'
                        : 'Confirm & Save to Archive'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
