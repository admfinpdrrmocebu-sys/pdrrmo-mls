'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  Pencil,
} from 'lucide-react';
import { AppLayoutShell } from '@/components/nav-route';
import { ViewOnlyNotice } from '@/components/auth';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase/client';
import { useEocIcsStore } from '@/lib/eoc/eoc-ics-store';
import {
  addCardToIcsChart,
  removeCardFromIcsChart,
  updateCardContactInIcsChart,
  type IcsAddTarget,
  type IcsCardContactPatch,
  type IcsChartData,
  type IcsExistingUserOption,
  type IcsPersonCard,
} from '@/app/eoc-management/_components/ics-types';
import {
  getAlertBadgeClasses,
  getStatusBadgeClasses,
} from '@/app/eoc-management/_components/types';
import { IcsWhiteboard } from './_components/ics-whiteboard';
import { AddIcsNodeModal } from './_components/add-ics-node-modal';
import {
  ViewIcsNodeModal,
  type ViewIcsNodeState,
} from './_components/view-ics-node-modal';

interface ProfileLookupRow {
  id: string;
  full_name: string | null;
  email: string | null;
  mobile_number?: string | null;
  secondary_mobile_number?: string | null;
  work_position?: string | null;
  position_title: string | null;
  division?: string | null;
  avatar_url: string | null;
}

interface LguContactLookupRow {
  id: string;
  municipality_city: string | null;
  contact_person: string | null;
  contact_number: string | null;
  secondary_contact_number?: string | null;
  email?: string | null;
}

interface AffiliatedContactLookupRow {
  id: string;
  company_division: string | null;
  contact_person: string | null;
  contact_number: string | null;
  secondary_contact_number?: string | null;
  email?: string | null;
}

function IcsWhiteboardScreenContent() {
  const searchParams = useSearchParams();
  const disasterId = searchParams.get('disasterId');

  const { canWrite, isViewOnly, profile, user } = useAuth();
  const { isDark } = useTheme();
  const canManage = canWrite('EOC Management');
  const viewOnly = isViewOnly('EOC Management');

  const {
    defaultIcsTemplate,
    records,
    isLoading,
    hasLoaded,
    error: storeError,
    updateDefaultIcs,
    updateDisasterIcs,
  } = useEocIcsStore();

  const [isEditMode, setIsEditMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [addTarget, setAddTarget] = useState<IcsAddTarget | null>(null);
  const [viewState, setViewState] = useState<ViewIcsNodeState | null>(null);
  const [existingUsers, setExistingUsers] = useState<
    readonly IcsExistingUserOption[]
  >([]);

  // Keep fullscreen state synced with browser Fullscreen API & Escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !addTarget && !viewState) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, addTarget, viewState]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (
          typeof document !== 'undefined' &&
          !document.fullscreenElement &&
          document.documentElement.requestFullscreen
        ) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback to CSS full-viewport overlay
      }
    } else {
      setIsFullscreen(false);
      try {
        if (typeof document !== 'undefined' && document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }
    }
  }, [isFullscreen]);

  // Load Contact Directory entries (Profiles, LGU Contacts, Affiliated Contacts) for autocomplete suggestions
  useEffect(() => {
    let active = true;

    async function fetchDirectoryContacts() {
      try {
        const [profilesRes, lguRes, affiliatedRes] = await Promise.all([
          supabase
            .from('profiles')
            .select(
              'id, full_name, email, mobile_number, secondary_mobile_number, work_position, position_title, division, avatar_url'
            )
            .eq('is_active', true)
            .order('full_name', { ascending: true }),
          supabase
            .from('lgu_contacts')
            .select(
              'id, municipality_city, contact_person, contact_number, secondary_contact_number, email'
            )
            .order('contact_person', { ascending: true }),
          supabase
            .from('affiliated_contacts')
            .select(
              'id, company_division, contact_person, contact_number, secondary_contact_number, email'
            )
            .order('contact_person', { ascending: true }),
        ]);

        if (!active) return;

        const combined: IcsExistingUserOption[] = [];

        if (!profilesRes.error && Array.isArray(profilesRes.data)) {
          for (const row of profilesRes.data as ProfileLookupRow[]) {
            const name = (row.full_name ?? '').trim();
            if (!name) continue;
            combined.push({
              id: row.id,
              fullName: name,
              primaryMobile: row.mobile_number ?? null,
              secondaryMobile: row.secondary_mobile_number ?? null,
              email: row.email,
              positionTitle:
                (row.work_position && row.work_position.trim()) ||
                row.position_title,
              division: row.division ?? null,
              organization: row.division ?? null,
              avatarUrl: row.avatar_url,
              source: 'profile',
              sourceLabel: 'Profile Directory',
            });
          }
        }

        if (!lguRes.error && Array.isArray(lguRes.data)) {
          for (const row of lguRes.data as LguContactLookupRow[]) {
            const name = (row.contact_person ?? '').trim();
            if (!name) continue;
            const lgu = (row.municipality_city ?? '').trim() || null;
            combined.push({
              id: `lgu:${row.id}`,
              fullName: name,
              primaryMobile: row.contact_number ?? null,
              secondaryMobile: row.secondary_contact_number ?? null,
              email: row.email ?? null,
              positionTitle: lgu ? `${lgu} DRRM Contact` : 'LGU Contact',
              division: lgu,
              organization: lgu,
              avatarUrl: null,
              source: 'lgu',
              sourceLabel: 'LGU Contact',
            });
          }
        }

        if (!affiliatedRes.error && Array.isArray(affiliatedRes.data)) {
          for (const row of affiliatedRes.data as AffiliatedContactLookupRow[]) {
            const name = (row.contact_person ?? '').trim();
            if (!name) continue;
            const org = (row.company_division ?? '').trim() || null;
            combined.push({
              id: `affiliated:${row.id}`,
              fullName: name,
              primaryMobile: row.contact_number ?? null,
              secondaryMobile: row.secondary_contact_number ?? null,
              email: row.email ?? null,
              positionTitle: org || 'Affiliated Contact',
              division: org,
              organization: org,
              avatarUrl: null,
              source: 'affiliated',
              sourceLabel: 'Affiliated Contact',
            });
          }
        }

        setExistingUsers(combined);
      } catch {
        // Keep empty list if offline
      }
    }

    void fetchDirectoryContacts();
    return () => {
      active = false;
    };
  }, []);

  const activeDisaster = disasterId
    ? records.find((r) => r.id === disasterId) ?? null
    : null;

  const isDisasterMode = Boolean(disasterId && activeDisaster);
  const activeChart: IcsChartData = isDisasterMode
    ? activeDisaster!.icsChart ?? defaultIcsTemplate
    : defaultIcsTemplate;

  const applyChartMutation = useCallback(
    (updater: (prev: IcsChartData) => IcsChartData) => {
      const actor = {
        userId: user?.id ?? null,
        userName: profile?.full_name?.trim() || user?.email || null,
      };
      if (isDisasterMode && activeDisaster) {
        void updateDisasterIcs(activeDisaster.id, updater, actor);
      } else {
        void updateDefaultIcs(updater, actor);
      }
    },
    [
      isDisasterMode,
      activeDisaster,
      updateDisasterIcs,
      updateDefaultIcs,
      user,
      profile,
    ]
  );

  const handleAddCard = useCallback(
    (
      target: IcsAddTarget,
      newCard: IcsPersonCard,
      subUnitLabel?: string
    ) => {
      applyChartMutation((prev) =>
        addCardToIcsChart(prev, target, newCard, subUnitLabel)
      );
    },
    [applyChartMutation]
  );

  const handleRemoveCard = useCallback(
    (cardId: string) => {
      applyChartMutation((prev) => removeCardFromIcsChart(prev, cardId));
    },
    [applyChartMutation]
  );

  const handleUpdateCardContact = useCallback(
    (cardId: string, patch: IcsCardContactPatch) => {
      applyChartMutation((prev) =>
        updateCardContactInIcsChart(prev, cardId, patch)
      );
      setViewState((prev) =>
        prev && prev.card.id === cardId
          ? {
              ...prev,
              card: {
                ...prev.card,
                primaryMobile: patch.primaryMobile ?? null,
                secondaryMobile: patch.secondaryMobile ?? null,
                email: patch.email ?? null,
              },
            }
          : prev
      );
    },
    [applyChartMutation]
  );

  const handleViewCard = useCallback(
    (card: IcsPersonCard, branchPath: string) => {
      setViewState({ card, branchPath });
    },
    []
  );

  // Wait for initial Supabase fetch before evaluating missing disasterId
  if (isLoading && !hasLoaded) {
    return (
      <div
        className={`w-full h-[640px] rounded-2xl border flex items-center justify-center gap-2 text-sm ${
          isDark
            ? 'bg-[#0F172A] border-[#1E293B] text-slate-300'
            : 'bg-white border-[#e2e8f0] text-[#434654]'
        }`}
      >
        <Loader2 className="w-4 h-4 animate-spin text-[#004ac6]" />
        <span>Loading Incident Command System chart...</span>
      </div>
    );
  }

  // Missing disaster ID fallback
  if (disasterId && !activeDisaster) {
    return (
      <div
        className={`rounded-2xl border p-10 text-center flex flex-col items-center gap-4 ${
          isDark
            ? 'bg-[#0F172A] border-[#1E293B] text-slate-200'
            : 'bg-white border-[#e2e8f0] text-[#191b23]'
        }`}
      >
        <p className="text-base font-semibold">
          Disaster record &ldquo;{disasterId}&rdquo; was not found.
        </p>
        <Link
          href="/eoc-management"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to EOC Management</span>
        </Link>
      </div>
    );
  }

  return (
    <div
      className={
        isFullscreen
          ? `fixed inset-0 z-[9950] w-screen h-dvh p-0 flex flex-col overflow-hidden ${
              isDark ? 'bg-[#020617]' : 'bg-[#f8fafc]'
            }`
          : 'w-full flex-1 flex flex-col gap-4 min-h-[calc(100vh-8.5rem)]'
      }
    >
      {viewOnly && !isFullscreen && (
        <ViewOnlyNotice
          screen="EOC Management"
          message="You are viewing the Incident Command System (ICS) whiteboard in read-only mode."
        />
      )}

      {storeError && !isFullscreen && (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${
            isDark
              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              : 'bg-[#ffdad6]/40 border-[#ba1a1a]/30 text-[#93000a]'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{storeError}</span>
        </div>
      )}

      {/* Top Page Header Bar (Hidden in Full Screen) */}
      {!isFullscreen && (
        <div
          className={`rounded-2xl border px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-xs shrink-0 ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#e2e8f0]'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Link
              href="/eoc-management"
              aria-label="Back to EOC Management"
              className={`p-2.5 rounded-full border transition-colors shrink-0 ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:bg-[#f3f3fd] hover:text-[#191b23]'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1
                  className={`text-xl sm:text-2xl font-semibold tracking-tight ${
                    isDark ? 'text-white' : 'text-[#191b23]'
                  }`}
                >
                  Incident Command System (ICS)
                </h1>

                {isDisasterMode && activeDisaster && (
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeClasses(
                        activeDisaster.status,
                        isDark
                      )}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          activeDisaster.status === 'Ongoing'
                            ? 'bg-[#004ac6] dark:bg-sky-400'
                            : 'bg-[#505f76] dark:bg-slate-400'
                        }`}
                      />
                      {activeDisaster.status}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getAlertBadgeClasses(
                        activeDisaster.alertCode,
                        isDark
                      )}`}
                    >
                      {activeDisaster.alertCode}
                    </span>
                  </>
                )}
              </div>

              {isDisasterMode && activeDisaster && (
                <p
                  className={`text-xs sm:text-sm truncate ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  {`${activeDisaster.codeName} • Organizational Chart`}
                </p>
              )}
            </div>
          </div>

          {/* Right Controls: Edit ICS Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {canManage && (
              <button
                type="button"
                onClick={() => setIsEditMode((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 active:scale-95 shadow-xs cursor-pointer ${
                  isEditMode
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#004ac6] hover:bg-[#003594] text-white'
                }`}
              >
                {isEditMode ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Done Editing</span>
                  </>
                ) : (
                  <>
                    <Pencil className="w-4 h-4" />
                    <span>Edit ICS</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive Pannable & Zoomable ICS Whiteboard Canvas */}
      <IcsWhiteboard
        chart={activeChart}
        isEditMode={isEditMode && canManage}
        isDark={isDark}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => void handleToggleFullscreen()}
        onRequestAdd={(target) => setAddTarget(target)}
        onRequestView={handleViewCard}
        onRemoveCard={handleRemoveCard}
      />

      {/* Add Component Modal (Existing User Suggestions + Manual Entry) */}
      <AddIcsNodeModal
        target={addTarget}
        isDark={isDark}
        existingUsers={existingUsers}
        onClose={() => setAddTarget(null)}
        onSubmit={handleAddCard}
      />

      {/* View Card Details Modal */}
      <ViewIcsNodeModal
        viewState={viewState}
        isEditMode={isEditMode && canManage}
        isDark={isDark}
        onClose={() => setViewState(null)}
        onRemove={handleRemoveCard}
        onUpdateContact={handleUpdateCardContact}
      />
    </div>
  );
}

export default function IcsWhiteboardPage() {
  return (
    <AppLayoutShell
      title="EOC Management"
      subtitle="Incident Command System (ICS)"
      screen="EOC Management"
      className="max-w-[1600px] flex flex-col"
    >
      <Suspense
        fallback={
          <div className="w-full h-[640px] rounded-2xl border border-[#e2e8f0] dark:border-[#1E293B] flex items-center justify-center text-sm text-slate-500">
            Loading Incident Command System Whiteboard...
          </div>
        }
      >
        <IcsWhiteboardScreenContent />
      </Suspense>
    </AppLayoutShell>
  );
}
