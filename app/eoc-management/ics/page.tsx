'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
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
  type IcsAddTarget,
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
  position_title: string | null;
  division?: string | null;
  avatar_url: string | null;
}

const FALLBACK_EXISTING_USERS: readonly IcsExistingUserOption[] = [
  {
    id: 'fallback-1',
    fullName: 'Capt. R. Garcia',
    positionTitle: 'Operations Lead Officer',
    division: 'Operations & Warning',
  },
  {
    id: 'fallback-2',
    fullName: 'Lt. M. Villanueva',
    positionTitle: 'Emergency Response Coordinator',
    division: 'Search & Rescue',
  },
  {
    id: 'fallback-3',
    fullName: 'Dennis FV Pastor',
    positionTitle: 'EOC Manager',
    division: 'Command Staff',
  },
  {
    id: 'fallback-4',
    fullName: 'Kevin Sanchez',
    positionTitle: 'IM Team Leader',
    division: 'Incident Management Team',
  },
  {
    id: 'fallback-5',
    fullName: 'Myrrha Daven',
    positionTitle: 'Operations Coordinator',
    division: 'Operations & Warning',
  },
  {
    id: 'fallback-6',
    fullName: 'Elvie Subang',
    positionTitle: 'Planning Coordinator',
    division: 'Research & Planning',
  },
  {
    id: 'fallback-7',
    fullName: 'Wilson Ramos',
    positionTitle: 'Logistics Coordinator',
    division: 'Administration & Training',
  },
  {
    id: 'fallback-8',
    fullName: 'Julius Camerino',
    positionTitle: 'RDANA Team Leader',
    division: 'RDANA Assessment',
  },
];

function IcsWhiteboardScreenContent() {
  const searchParams = useSearchParams();
  const disasterId = searchParams.get('disasterId');

  const { canWrite, isViewOnly } = useAuth();
  const { isDark } = useTheme();
  const canManage = canWrite('EOC Management');
  const viewOnly = isViewOnly('EOC Management');

  const {
    defaultIcsTemplate,
    records,
    updateDefaultIcs,
    updateDisasterIcs,
  } = useEocIcsStore();

  const [isEditMode, setIsEditMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [addTarget, setAddTarget] = useState<IcsAddTarget | null>(null);
  const [viewState, setViewState] = useState<ViewIcsNodeState | null>(null);
  const [existingUsers, setExistingUsers] = useState<
    readonly IcsExistingUserOption[]
  >(FALLBACK_EXISTING_USERS);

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

  // Load existing registered MLS users from Supabase `profiles` for name autocomplete
  useEffect(() => {
    let active = true;

    async function fetchUsers() {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(
            'id, full_name, email, position_title, division, avatar_url'
          )
          .eq('is_active', true)
          .order('full_name', { ascending: true });

        if (!active || error || !data) return;

        const mapped: IcsExistingUserOption[] = (data as ProfileLookupRow[])
          .filter((row) => Boolean(row.full_name && row.full_name.trim()))
          .map((row) => ({
            id: row.id,
            fullName: (row.full_name ?? '').trim(),
            email: row.email,
            positionTitle: row.position_title,
            division: row.division ?? null,
            avatarUrl: row.avatar_url,
          }));

        if (mapped.length > 0) {
          setExistingUsers(mapped);
        }
      } catch {
        // Keep fallback user suggestions when offline
      }
    }

    void fetchUsers();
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
      if (isDisasterMode && activeDisaster) {
        updateDisasterIcs(activeDisaster.id, updater);
      } else {
        updateDefaultIcs(updater);
      }
    },
    [isDisasterMode, activeDisaster, updateDisasterIcs, updateDefaultIcs]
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

  const handleViewCard = useCallback(
    (card: IcsPersonCard, branchPath: string) => {
      setViewState({ card, branchPath });
    },
    []
  );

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
