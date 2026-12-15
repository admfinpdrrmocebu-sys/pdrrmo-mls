'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppLayoutShell } from '@/components/nav-route';
import { ViewOnlyNotice } from '@/components/auth';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { useEocIcsStore } from '@/lib/eoc/eoc-ics-store';
import {
  useEocRdanaStore,
  type RdanaMutationResult,
} from '@/lib/eoc/eoc-rdana-store';
import {
  RDANA_FORM_META,
  RDANA_SECTIONS,
  createEmptyRdanaFormData,
  type RdanaFormData,
  type RdanaFormNumber,
} from '../_components/rdana-types';
import { RdanaFormSections } from './_components/rdana-form-sections';
import { RdanaCardSelect } from './_components/rdana-card-select';
import { ConfirmRdanaSubmitModal } from './_components/confirm-rdana-submit-modal';
import {
  getRdanaRequiredProgress,
  validateRdanaForm,
  type RdanaFormErrors,
} from './_components/rdana-validation';

const TOTAL_SECTIONS = RDANA_SECTIONS.length;

interface RdanaFormEditorProps {
  formNumber: RdanaFormNumber;
  isEditing: boolean;
  isArchived: boolean;
  disasterId: string | null;
  disasterCodeName: string | null;
  initialData: RdanaFormData;
  isDark: boolean;
  canManage: boolean;
  onSubmitForm: (data: RdanaFormData) => Promise<RdanaMutationResult>;
}

function RdanaFormEditor({
  formNumber,
  isEditing,
  isArchived,
  disasterId,
  disasterCodeName,
  initialData,
  isDark,
  canManage,
  onSubmitForm,
}: RdanaFormEditorProps) {
  const canEdit = canManage && !isArchived;
  const router = useRouter();
  const [currentSection, setCurrentSection] = useState(1);
  const [formData, setFormData] = useState<RdanaFormData>(initialData);
  const [errors, setErrors] = useState<RdanaFormErrors>({});
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const sectionMeta =
    RDANA_SECTIONS[currentSection - 1] ?? RDANA_SECTIONS[0];
  const requiredProgress = useMemo(
    () => getRdanaRequiredProgress(formData),
    [formData]
  );
  const progressPercent = requiredProgress.percentage;
  const progressWidth = `${requiredProgress.percentage}%`;

  const backHref = disasterId
    ? `/eoc-management/rdana?disasterId=${encodeURIComponent(disasterId)}`
    : '/eoc-management/rdana';

  const handleFieldChange = <K extends keyof RdanaFormData>(
    key: K,
    value: RdanaFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (validationNotice) {
      setValidationNotice(null);
    }
  };

  const goToSection = (target: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_SECTIONS, target));
    setCurrentSection(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrimaryAction = () => {
    if (currentSection < TOTAL_SECTIONS) {
      goToSection(currentSection + 1);
      return;
    }

    if (!canEdit) {
      router.push(backHref);
      return;
    }

    const { nextErrors, firstErrorSection, missingCount, missingSections } =
      validateRdanaForm(formData);
    if (firstErrorSection !== null) {
      setErrors(nextErrors);
      const sectionList = missingSections
        .slice(0, 4)
        .map((s) => `Section ${s}`)
        .join(', ');
      const suffix =
        missingSections.length > 4
          ? `, +${missingSections.length - 4} more`
          : '';
      setValidationNotice(
        `${missingCount} required ${
          missingCount === 1 ? 'field is' : 'fields are'
        } still incomplete (${sectionList}${suffix}). Please complete them before submitting.`
      );
      if (firstErrorSection !== currentSection) {
        goToSection(firstErrorSection);
      }
      return;
    }

    setIsConfirmModalOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (isSaving) return;
    setIsSaving(true);
    const res = await onSubmitForm(formData);
    setIsSaving(false);
    setIsConfirmModalOpen(false);
    if (!res.ok) {
      setValidationNotice(res.error ?? 'Failed to save RDANA form.');
      return;
    }
    router.push(backHref);
  };

  const formMeta = RDANA_FORM_META[formNumber];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-12">
      {/* 1. BACK LINK & TITLE HEADER */}
      <div className="flex flex-col gap-3">
        <div>
          <Link
            href={backHref}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
              isDark
                ? 'text-slate-400 hover:text-sky-300'
                : 'text-[#434654] hover:text-[#003594]'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to RDANA Management</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1
              className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                isDark ? 'text-white' : 'text-[#191b23]'
              }`}
            >
              Rapid Damage Assessment &amp; Needs Analysis (RDANA)
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span
                className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold ${
                  isDark
                    ? 'bg-[#004AC6]/25 text-sky-300'
                    : 'bg-[#dbe1ff] text-[#003594]'
                }`}
              >
                {formMeta.title}
              </span>
              {disasterCodeName && (
                <span
                  className={`text-xs font-medium ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  • {disasterCodeName}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {isArchived ? (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${
            isDark
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            This RDANA report has been archived. Editing is permanently disabled.
          </span>
        </div>
      ) : (
        !canManage && (
          <ViewOnlyNotice
            screen="EOC Management"
            message="You are viewing this RDANA form in read-only mode."
          />
        )
      )}

      {validationNotice && (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${
            isDark
              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              : 'bg-[#ffdad6]/40 border-[#ba1a1a]/30 text-[#93000a]'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationNotice}</span>
        </div>
      )}

      {/* 2. MAIN PAGINATED FORM CARD */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handlePrimaryAction();
        }}
        noValidate
        className={`rounded-2xl border shadow-xs flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#0F172A] border-[#1E293B]'
            : 'bg-white border-[#e2e8f0]'
        }`}
      >
        {/* Top Progress & Section Header */}
        <div
          className={`p-6 border-b flex flex-col gap-4 ${
            isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2
              className={`text-base font-semibold ${
                isDark ? 'text-white' : 'text-[#191b23]'
              }`}
            >
              {sectionMeta.number}. {sectionMeta.title}
            </h2>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="min-w-[205px]">
                <RdanaCardSelect
                  ariaLabel="Jump to RDANA section"
                  isDark={isDark}
                  size="pill-sm"
                  minMenuWidth={240}
                  value={String(currentSection)}
                  options={RDANA_SECTIONS.map((sec) => ({
                    value: String(sec.number),
                    label: `${sec.number}. ${sec.shortTitle}`,
                  }))}
                  onChange={(val) => goToSection(Number(val))}
                />
              </div>

              <span className="px-3.5 py-1 rounded-full bg-[#003594] text-white text-xs font-semibold shrink-0 tabular-nums">
                Section {currentSection} of {TOTAL_SECTIONS}
              </span>
            </div>
          </div>

          {/* Required Fields Progress Bar with Percentage Bubble */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className={`font-medium ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              >
                Required Fields Completed
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  isDark ? 'text-sky-300' : 'text-[#003594]'
                }`}
              >
                {requiredProgress.filledCount} of {requiredProgress.totalCount}{' '}
                ({progressPercent}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="RDANA Required Fields Completion Progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className={`w-full rounded-full h-3 relative overflow-visible mt-0.5 ${
                isDark ? 'bg-slate-800' : 'bg-[#f3f3fd]'
              }`}
            >
              <motion.div
                initial={false}
                animate={{ width: progressWidth }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="h-full bg-[#003594] dark:bg-[#004ac6] rounded-full relative"
              >
                <span
                  className={`absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 shadow-xs flex items-center justify-center text-[10px] font-bold leading-none tabular-nums ${
                    progressPercent < 6
                      ? 'left-0 translate-x-0'
                      : 'right-0 translate-x-1/2'
                  } ${
                    isDark
                      ? 'bg-[#0F172A] text-sky-300 border-[#004ac6]'
                      : 'bg-white text-[#003594] border-[#003594]'
                  }`}
                >
                  {progressPercent}%
                </span>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Form Section Content */}
        <div className="p-6 md:p-8 flex-1 min-h-[260px]">
          <motion.div
            key={currentSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <RdanaFormSections
              currentSection={currentSection}
              data={formData}
              isDark={isDark}
              readOnly={!canEdit}
              errors={errors}
              onChange={handleFieldChange}
            />
          </motion.div>
        </div>

        {/* Sticky Bottom Pagination Footer */}
        <div
          className={`px-6 py-4 border-t flex items-center justify-between gap-4 sticky bottom-0 z-20 ${
            isDark
              ? 'bg-[#0B1220]/95 border-[#1E293B] backdrop-blur-xs'
              : 'bg-[#f3f3fd]/95 border-[#e2e8f0] backdrop-blur-xs'
          }`}
        >
          <button
            type="button"
            disabled={currentSection === 1}
            onClick={() => goToSection(currentSection - 1)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-[#1E293B] text-slate-200 hover:bg-slate-800'
                : 'bg-white border-[#e2e8f0] text-[#191b23] hover:bg-[#e7eeff]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#003594] hover:bg-[#004ac6] text-white text-sm font-semibold transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
          >
            {currentSection === TOTAL_SECTIONS ? (
              canEdit ? (
                <>
                  <span>
                    {isEditing ? 'Save RDANA Form' : 'Submit RDANA Form'}
                  </span>
                  <CheckCircle2 className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Done Viewing</span>
                  <CheckCircle2 className="w-4 h-4" />
                </>
              )
            ) : (
              <>
                <span>Next Section</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Floating Submit / Save Confirmation Modal */}
      <ConfirmRdanaSubmitModal
        isOpen={isConfirmModalOpen}
        isEditing={isEditing}
        isSaving={isSaving}
        formNumber={formNumber}
        operationName={formData.operationName}
        locationLabel={[
          formData.barangay,
          formData.cityMunicipality,
          formData.province,
        ]
          .filter(Boolean)
          .join(', ')}
        filledCount={requiredProgress.filledCount}
        totalCount={requiredProgress.totalCount}
        isDark={isDark}
        onClose={() => {
          if (!isSaving) setIsConfirmModalOpen(false);
        }}
        onConfirm={() => void handleConfirmSubmit()}
      />
    </div>
  );
}

function RdanaFormPageContent() {
  const searchParams = useSearchParams();
  const formParam = searchParams.get('form');
  const disasterId = searchParams.get('disasterId');
  const formNumber: RdanaFormNumber = formParam === '2' ? 2 : 1;

  const { canWrite, profile, user } = useAuth();
  const { isDark } = useTheme();
  const canManage = canWrite('EOC Management');

  const {
    records,
    isLoading: isLoadingDisasters,
    hasLoaded: hasLoadedDisasters,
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
    saveForm,
  } = useEocRdanaStore(disasterId);
  const existingEntry = formNumber === 2 ? form2 : form1;

  const initialData = useMemo<RdanaFormData>(() => {
    if (existingEntry.data) {
      return existingEntry.data;
    }
    return createEmptyRdanaFormData({
      operationName: activeDisaster?.codeName ?? '',
      disasterType: activeDisaster?.type ?? 'Typhoon / Tropical Cyclone',
      signOffName: profile?.full_name ?? '',
      signOffDesignation: profile?.position_title ?? '',
      signOffContact: profile?.mobile_number ?? '',
      signOffEmail: profile?.email ?? '',
    });
  }, [existingEntry.data, activeDisaster, profile]);

  const editorKey = `${disasterId ?? 'default'}-${formNumber}-${
    existingEntry.updatedAt ?? 'new'
  }`;

  const isInitialLoading =
    (isLoadingDisasters && !hasLoadedDisasters) ||
    (isLoadingRdana && !hasLoadedRdana);

  return (
    <AppLayoutShell
      title="RDANA Form"
      subtitle={RDANA_FORM_META[formNumber].title}
      screen="EOC Management"
    >
      {isInitialLoading ? (
        <div
          className={`w-full max-w-7xl mx-auto rounded-2xl border p-12 flex items-center justify-center gap-2.5 text-sm ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B] text-slate-300'
              : 'bg-white border-[#e2e8f0] text-[#434654]'
          }`}
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#004ac6]" />
          <span>Loading RDANA form...</span>
        </div>
      ) : !disasterId || !activeDisaster ? (
        <div
          className={`w-full max-w-3xl mx-auto rounded-2xl border p-10 text-center flex flex-col items-center gap-4 ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B] text-slate-200'
              : 'bg-white border-[#e2e8f0] text-[#191b23]'
          }`}
        >
          <p className="text-base font-semibold">
            {disasterId
              ? 'Selected disaster record was not found.'
              : 'Please open an RDANA form from a disaster record in EOC Management.'}
          </p>
          <Link
            href="/eoc-management"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to EOC Management</span>
          </Link>
        </div>
      ) : (
        <RdanaFormEditor
          key={editorKey}
          formNumber={formNumber}
          isEditing={existingEntry.status === 'submitted'}
          isArchived={archive.archived}
          disasterId={disasterId}
          disasterCodeName={activeDisaster.codeName}
          initialData={initialData}
          isDark={isDark}
          canManage={canManage}
          onSubmitForm={(data) => saveForm(formNumber, data, user?.id ?? null)}
        />
      )}
    </AppLayoutShell>
  );
}

export default function RdanaFormPage() {
  return (
    <Suspense fallback={null}>
      <RdanaFormPageContent />
    </Suspense>
  );
}
