'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  Info,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AppLayoutShell } from '@/components/nav-route';
import { ViewOnlyNotice } from '@/components/auth';
import { EocProgressBanner } from '@/components/eoc/eoc-progress-banner';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { useEocIcsStore } from '@/lib/eoc/eoc-ics-store';
import { useEocRdanaStore } from '@/lib/eoc/eoc-rdana-store';
import {
  getAlertBadgeClasses,
  getStatusBadgeClasses,
} from '@/app/eoc-management/_components/types';
import {
  RDANA_FORM_META,
  type RdanaFormEntry,
  type RdanaFormNumber,
} from './_components/rdana-types';
import {
  buildRdanaPdfDocument,
  type BuiltRdanaPdf,
} from './_components/rdana-pdf';
import { DeleteRdanaModal } from './_components/delete-rdana-modal';
import { RdanaArchivePreviewModal } from './_components/rdana-archive-preview-modal';

function RdanaManagementContent() {
  const searchParams = useSearchParams();
  const disasterId = searchParams.get('disasterId');

  const { canWrite, isViewOnly, profile, user } = useAuth();
  const { isDark } = useTheme();
  const canManage = canWrite('EOC Management');
  const viewOnly = isViewOnly('EOC Management');

  const {
    records,
    isLoading: isLoadingDisasters,
    hasLoaded: hasLoadedDisasters,
    error: disasterStoreError,
  } = useEocIcsStore();

  const activeDisaster = useMemo(
    () => (disasterId ? records.find((r) => r.id === disasterId) ?? null : null),
    [records, disasterId]
  );

  const {
    form1,
    form2,
    archive,
    isLoading: isLoadingRdana,
    hasLoaded: hasLoadedRdana,
    error: rdanaStoreError,
    deleteForm,
    archiveRecord,
  } = useEocRdanaStore(disasterId);

  const [deletingFormNumber, setDeletingFormNumber] =
    useState<RdanaFormNumber | null>(null);
  const [previewPdf, setPreviewPdf] = useState<BuiltRdanaPdf | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [archiveToast, setArchiveToast] = useState<string | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  // Revoke any active object URL on unmount
  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

  const forms: RdanaFormEntry[] = [form1, form2];
  const hasSubmittedForm = forms.some(
    (entry) => entry.status === 'submitted' && entry.data
  );
  const isArchived = archive.archived;

  const disasterLabel =
    activeDisaster?.codeName ??
    form1.data?.operationName ??
    form2.data?.operationName ??
    'Cebu PDRRMO Operation';

  const buildFormHref = (formNumber: RdanaFormNumber) => {
    const params = new URLSearchParams({ form: String(formNumber) });
    if (disasterId) {
      params.set('disasterId', disasterId);
    }
    return `/eoc-management/rdana/form?${params.toString()}`;
  };

  const handleClosePreview = () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    setPreviewPdf(null);
  };

  const handleOpenArchivePreview = () => {
    const sourceForms: RdanaFormEntry[] =
      isArchived && archive.snapshotData
        ? [archive.snapshotData.form1, archive.snapshotData.form2]
        : forms;

    if (!sourceForms.some((e) => e.status === 'submitted' && e.data)) return;

    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }

    const built = buildRdanaPdfDocument({
      disasterLabel,
      disasterId: activeDisaster?.disasterCode ?? disasterId,
      forms: sourceForms,
    });
    if (!built) return;
    activeBlobUrlRef.current = built.blobUrl;
    setPreviewPdf(built);
  };

  const handleConfirmArchive = async () => {
    if (isArchived || !previewPdf || !canManage || isArchiving) return;
    setActionError(null);
    setIsArchiving(true);

    const officerName =
      profile?.full_name?.trim() ||
      user?.email?.split('@')[0] ||
      'Operations Officer';

    const res = await archiveRecord({
      archivedById: user?.id ?? null,
      archivedBy: officerName,
      fileName: previewPdf.fileName,
      fileSizeBytes: previewPdf.blob.size,
    });

    setIsArchiving(false);
    handleClosePreview();

    if (!res.ok) {
      setActionError(res.error ?? 'Failed to save RDANA to archive.');
      return;
    }

    setArchiveToast('RDANA saved to archive — editing is now locked');
    window.setTimeout(() => setArchiveToast(null), 4000);
  };

  const handleConfirmDeleteForm = async (formNumber: RdanaFormNumber) => {
    setActionError(null);
    const res = await deleteForm(formNumber);
    if (!res.ok && res.error) {
      setActionError(res.error);
    }
  };

  const deletingEntry =
    deletingFormNumber === 1
      ? form1
      : deletingFormNumber === 2
      ? form2
      : null;

  const isInitialLoading =
    (isLoadingDisasters && !hasLoadedDisasters) ||
    (isLoadingRdana && !hasLoadedRdana);

  const combinedError = actionError || rdanaStoreError || disasterStoreError;

  return (
    <AppLayoutShell
      title="RDANA Management"
      subtitle="Rapid Damage Assessment & Needs Analysis"
      screen="EOC Management"
    >
      <div className="w-full max-w-7xl mx-auto space-y-6 pb-12">
        {/* 1. BACK NAV + PAGE HEADER */}
        <div className="flex flex-col gap-3">
          <div>
            <Link
              href="/eoc-management"
              className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                isDark
                  ? 'text-slate-400 hover:text-sky-300'
                  : 'text-[#434654] hover:text-[#003594]'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to EOC Management</span>
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isDark ? 'text-white' : 'text-[#191b23]'
                }`}
              >
                RDANA Management
              </h1>
              <p
                className={`text-sm ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              >
                Manage initial 24-hour field reports and detailed sectoral damage
                &amp; recovery assessments.
              </p>
            </div>

            {activeDisaster && (
              <div
                className={`inline-flex items-center gap-2 flex-wrap px-4 py-2 rounded-2xl border self-start sm:self-center ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <span
                  className={`text-xs font-semibold ${
                    isDark ? 'text-slate-200' : 'text-[#191b23]'
                  }`}
                >
                  {activeDisaster.codeName}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getStatusBadgeClasses(
                    activeDisaster.status,
                    isDark
                  )}`}
                >
                  {activeDisaster.status}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getAlertBadgeClasses(
                    activeDisaster.alertCode,
                    isDark
                  )}`}
                >
                  {activeDisaster.alertCode}
                </span>
              </div>
            )}
          </div>
        </div>

        {viewOnly && (
          <ViewOnlyNotice
            screen="EOC Management"
            message="You are viewing RDANA Management in read-only mode."
          />
        )}

        {combinedError && (
          <div
            role="alert"
            className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium ${
              isDark
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                : 'bg-[#ffdad6]/40 border-[#ba1a1a]/30 text-[#93000a]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{combinedError}</span>
            </div>
            {actionError && (
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
                className="p-1 rounded-full hover:bg-black/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* 2. EMERGENCY OPERATION COMMAND (EOC) STATUS BAR */}
        <section aria-label="Emergency Operation Command Status">
          <EocProgressBanner isOnEocManagement />
        </section>

        {/* Loading / Missing Disaster Guard */}
        {isInitialLoading ? (
          <div
            className={`rounded-2xl border p-12 flex items-center justify-center gap-2.5 text-sm ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-300'
                : 'bg-white border-[#e2e8f0] text-[#434654]'
            }`}
          >
            <Loader2 className="w-4 h-4 animate-spin text-[#004ac6]" />
            <span>Loading RDANA reports...</span>
          </div>
        ) : !disasterId || !activeDisaster ? (
          <div
            className={`rounded-2xl border p-10 text-center flex flex-col items-center gap-4 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-200'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            <p className="text-base font-semibold">
              {disasterId
                ? 'Selected disaster record was not found.'
                : 'Select a disaster record from EOC Management to manage its RDANA reports.'}
            </p>
            <Link
              href="/eoc-management"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go to EOC Management</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Archived & Locked Status Banner */}
            {isArchived && (
              <div
                className={`rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <Lock className="w-4 h-4 shrink-0 text-emerald-500" />
                  <span>
                    <strong>RDANA Archived &amp; Locked</strong> — Archived on{' '}
                    {archive.archivedAt ?? '—'}
                    {archive.archivedBy ? ` by ${archive.archivedBy}` : ''}. Editing
                    is permanently disabled.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenArchivePreview}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors self-start sm:self-center cursor-pointer ${
                    isDark
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100/60'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Archived PDF</span>
                </button>
              </div>
            )}

            {/* 3. RDANA FORMS HEADER ROW */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <h2
                className={`text-xl font-semibold tracking-tight ${
                  isDark ? 'text-white' : 'text-[#191b23]'
                }`}
              >
                RDANA Forms
              </h2>

              <div className="flex items-center gap-3 flex-wrap">
                {archiveToast && (
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${
                      isDark
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {archiveToast}
                  </span>
                )}

                {isArchived ? (
                  <button
                    type="button"
                    disabled
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-sm font-semibold opacity-75 cursor-not-allowed ${
                      isDark
                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Saved to Archive</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenArchivePreview}
                    disabled={!hasSubmittedForm || !canManage}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium shadow-xs transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Save to Archive</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4. RDANA FORM CARDS GRID (2 COLUMNS) */}
            <section
              aria-label="RDANA Form Cards"
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {forms.map((entry) => {
                const meta = RDANA_FORM_META[entry.formNumber];
                const isSubmitted = entry.status === 'submitted';
                const CardIcon =
                  entry.formNumber === 1 ? ClipboardCheck : FileCheck2;

                return (
                  <div
                    key={entry.formNumber}
                    className={`rounded-2xl p-6 shadow-xs border flex flex-col justify-between gap-6 transition-colors ${
                      isDark
                        ? 'bg-[#0F172A] border-[#1E293B]'
                        : 'bg-white border-[#e2e8f0]'
                    }`}
                  >
                    {/* Card Body */}
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              isSubmitted
                                ? isDark
                                  ? 'bg-[#004AC6]/25 text-sky-300'
                                  : 'bg-[#e7eeff] text-[#003594]'
                                : isDark
                                ? 'bg-slate-800 text-slate-400'
                                : 'bg-[#f3f3fd] text-[#434654]'
                            }`}
                          >
                            <CardIcon className="w-5 h-5" />
                          </div>
                          <h3
                            className={`text-lg font-semibold tracking-tight truncate ${
                              isDark ? 'text-white' : 'text-[#191b23]'
                            }`}
                          >
                            {meta.title}
                          </h3>
                        </div>

                        {isSubmitted ? (
                          isArchived ? (
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                                isDark
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              <Lock className="w-3 h-3" />
                              Archived
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                                isDark
                                  ? 'bg-[#004AC6]/25 text-sky-300'
                                  : 'bg-[#d4e3ff] text-[#003594]'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#004ac6] dark:bg-sky-400" />
                              Submitted
                            </span>
                          )
                        ) : (
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                              isDark
                                ? 'bg-slate-800 text-slate-400'
                                : 'bg-[#e2e2ec] text-[#434654]'
                            }`}
                          >
                            Not Created
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-sm ${
                          isDark ? 'text-slate-300' : 'text-[#434654]'
                        }`}
                      >
                        {meta.subtitle}
                      </p>

                      <div
                        className={`flex items-center gap-1.5 text-xs pt-1 ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        {isSubmitted ? (
                          <>
                            <Clock className="w-4 h-4 shrink-0" />
                            <span>Last updated: {entry.updatedAt ?? '—'}</span>
                          </>
                        ) : (
                          <>
                            <Info className="w-4 h-4 shrink-0" />
                            <span>No submission recorded yet</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div
                      className={`grid grid-cols-1 gap-3 pt-4 border-t ${
                        isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
                      }`}
                    >
                      {isArchived ? (
                        <button
                          type="button"
                          disabled
                          className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium opacity-60 cursor-not-allowed ${
                            isDark
                              ? 'border-[#1E293B] bg-slate-900 text-slate-400'
                              : 'border-[#e2e8f0] bg-[#f3f3fd] text-[#737685]'
                          }`}
                        >
                          <Lock className="w-4 h-4" />
                          <span>
                            {isSubmitted
                              ? 'Edit (Archived)'
                              : 'Create RDANA (Archived)'}
                          </span>
                        </button>
                      ) : isSubmitted ? (
                        <Link
                          href={buildFormHref(entry.formNumber)}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-2xs"
                        >
                          {canManage ? (
                            <>
                              <Pencil className="w-4 h-4" />
                              <span>Edit</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4" />
                              <span>View Form</span>
                            </>
                          )}
                        </Link>
                      ) : canManage ? (
                        <Link
                          href={buildFormHref(entry.formNumber)}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-2xs"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Create RDANA</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium opacity-60 cursor-not-allowed ${
                            isDark
                              ? 'border-[#1E293B] bg-slate-900 text-slate-400'
                              : 'border-[#e2e8f0] bg-[#f3f3fd] text-[#737685]'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                          <span>Create RDANA</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!isSubmitted || !canManage || isArchived}
                        onClick={() => setDeletingFormNumber(entry.formNumber)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-200 ${
                          isSubmitted && canManage && !isArchived
                            ? isDark
                              ? 'border-rose-500/35 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 cursor-pointer'
                              : 'border-[#ba1a1a]/30 text-[#ba1a1a] bg-[#ffdad6]/20 hover:bg-[#ffdad6]/50 active:scale-95 cursor-pointer'
                            : isDark
                            ? 'border-[#1E293B] text-slate-500 bg-slate-900/60 opacity-60 cursor-not-allowed'
                            : 'border-[#e2e8f0] text-[#737685] bg-[#f3f3fd] opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        )}
      </div>

      {/* Delete RDANA Confirmation Modal */}
      <DeleteRdanaModal
        formNumber={deletingFormNumber}
        updatedAt={deletingEntry?.updatedAt ?? null}
        isDark={isDark}
        onClose={() => setDeletingFormNumber(null)}
        onConfirm={(num) => void handleConfirmDeleteForm(num)}
      />

      {/* Official PDF Archive Preview & Confirmation Modal */}
      <RdanaArchivePreviewModal
        isOpen={Boolean(previewPdf)}
        pdf={previewPdf}
        disasterLabel={disasterLabel}
        archive={archive}
        canManage={canManage}
        isArchiving={isArchiving}
        isDark={isDark}
        onClose={handleClosePreview}
        onConfirmArchive={() => void handleConfirmArchive()}
      />
    </AppLayoutShell>
  );
}

export default function RdanaManagementPage() {
  return (
    <Suspense fallback={null}>
      <RdanaManagementContent />
    </Suspense>
  );
}
