'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Siren,
  ArrowLeft,
  ArrowRight,
  Archive,
  User,
  Calendar,
  Clock,
  AlertTriangle,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Power,
  History,
  ShieldAlert,
  MoreVertical,
  Eye,
  Trash2,
  ChevronDown,
  Check,
  CloudLightning,
  Activity,
  Droplets,
  Mountain,
  Flame,
  Compass,
  Wind,
  HeartPulse,
  SlidersHorizontal,
  ClipboardCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppLayoutShell } from '@/components/nav-route';
import { ViewOnlyNotice } from '@/components/auth';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import {
  useEoc,
  resolveEocRecordStage,
  type EocActivationRecord,
} from '@/lib/eoc/eoc-context';
import { EocLifecycleProgress } from '@/components/eoc/eoc-lifecycle-progress';
import { useEocIcsStore } from '@/lib/eoc/eoc-ics-store';
import { useEocRdanaStoreState } from '@/lib/eoc/eoc-rdana-store';
import { supabase } from '@/lib/supabase/client';

interface DisasterTypeOption {
  value: string;
  label: string;
  subtitle: string;
  badge: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DISASTER_TYPE_OPTIONS: readonly DisasterTypeOption[] = [
  {
    value: 'Typhoon / Tropical Cyclone',
    label: 'Typhoon / Tropical Cyclone',
    subtitle: 'TCWS signal alerts & gale force winds',
    badge: 'Weather',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    icon: Wind,
  },
  {
    value: 'Earthquake',
    label: 'Earthquake',
    subtitle: 'Seismic shaking, intensity & aftershocks',
    badge: 'Seismic',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    icon: Activity,
  },
  {
    value: 'Flooding / Flash Flood',
    label: 'Flooding / Flash Flood',
    subtitle: 'River overflow & urban inundation',
    badge: 'Hydro',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    icon: Droplets,
  },
  {
    value: 'Landslide',
    label: 'Landslide',
    subtitle: 'Slope failure, mudslide & road block',
    badge: 'Geo',
    badgeClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
    icon: Mountain,
  },
  {
    value: 'Fire Incident',
    label: 'Fire Incident',
    subtitle: 'Structural, grass, or industrial fire alert',
    badge: 'Fire',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    icon: Flame,
  },
  {
    value: 'Volcanic Activity',
    label: 'Volcanic Activity',
    subtitle: 'Ashfall, unrest & alert level escalation',
    badge: 'Hazard',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-300',
    icon: AlertTriangle,
  },
  {
    value: 'Tsunami Advisory',
    label: 'Tsunami Advisory',
    subtitle: 'Coastal surge & evacuation standby',
    badge: 'Marine',
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
    icon: Compass,
  },
  {
    value: 'Severe Weather / LPA',
    label: 'Severe Weather / LPA',
    subtitle: 'Heavy rainfall warning & thunderstorms',
    badge: 'Rain',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    icon: CloudLightning,
  },
  {
    value: 'Mass Casualty Incident',
    label: 'Mass Casualty Incident',
    subtitle: 'Multi-agency medical & trauma response',
    badge: 'Medical',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    icon: HeartPulse,
  },
  {
    value: 'Other',
    label: 'Other Emergency',
    subtitle: 'Specify custom incident or command event',
    badge: 'Custom',
    badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    icon: SlidersHorizontal,
  },
] as const;

function formatDateDisplay(date: Date): string {
  return date.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateIsoLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeDisplay(date: Date): string {
  return date.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-PH', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function EocActivationSettingsPage() {
  const { user, profile, canWrite, isViewOnly } = useAuth();
  const { isDark } = useTheme();
  const {
    activeEoc,
    eocStage,
    isEocActive,
    isPostDisaster,
    refreshEocStatus,
    broadcastEocUpdate,
  } = useEoc();

  const canManage = canWrite('Settings');
  const viewOnly = isViewOnly('Settings');

  // Dynamic Supabase EOC Management & RDANA stores used to validate EOC Deactivation readiness
  const {
    records: eocRecords,
    isLoading: isLoadingEocRecords,
    hasLoaded: hasLoadedEocRecords,
  } = useEocIcsStore();
  const {
    byDisaster: rdanaByDisaster,
    isLoading: isLoadingRdanaRecords,
    hasLoaded: hasLoadedRdanaRecords,
  } = useEocRdanaStoreState();

  const isLoadingDeactivationChecks =
    (isLoadingEocRecords && !hasLoadedEocRecords) ||
    (isLoadingRdanaRecords && !hasLoadedRdanaRecords);

  const activeEocId = activeEoc?.id ?? null;

  const deactivationCheck = useMemo(() => {
    // Scope to disasters created under the active EOC session when present;
    // otherwise check all registered disasters in eoc_disasters.
    const scopedRecords = activeEocId
      ? eocRecords.filter(
          (r) => !r.eocActivationId || r.eocActivationId === activeEocId
        )
      : eocRecords;

    const hasRecords = scopedRecords.length > 0;
    const uncompletedRecords = scopedRecords.filter(
      (r) => r.status !== 'Completed'
    );
    const nonWhiteRecords = scopedRecords.filter(
      (r) => r.alertCode !== 'Code White'
    );
    const unarchivedRdanaRecords = scopedRecords.filter(
      (r) => !rdanaByDisaster[r.id]?.archive?.archived
    );

    const allCompleted = hasRecords && uncompletedRecords.length === 0;
    const allCodeWhite = hasRecords && nonWhiteRecords.length === 0;
    const allRdanaArchived = hasRecords && unarchivedRdanaRecords.length === 0;

    return {
      totalRecords: scopedRecords.length,
      hasRecords,
      uncompletedRecords,
      nonWhiteRecords,
      unarchivedRdanaRecords,
      allCompleted,
      allCodeWhite,
      allRdanaArchived,
      isValid:
        !isLoadingDeactivationChecks &&
        hasRecords &&
        allCompleted &&
        allCodeWhite &&
        allRdanaArchived,
    };
  }, [activeEocId, eocRecords, rdanaByDisaster, isLoadingDeactivationChecks]);

  // Modals State (Strict 3-Stage Progression: Standby -> Active -> Post-Disaster -> Fully Deactivated)
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [isEndOperationModalOpen, setIsEndOperationModalOpen] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live clock for Auto-Fetch display inside Activation Modal
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  // Manual Activation Form State
  const [disasterTypePreset, setDisasterTypePreset] = useState<string>(
    DISASTER_TYPE_OPTIONS[0].value
  );
  const [isDisasterMenuOpen, setIsDisasterMenuOpen] = useState(false);
  const disasterMenuRef = useRef<HTMLDivElement | null>(null);
  const [customDisasterType, setCustomDisasterType] = useState('');
  const [detailsMessage, setDetailsMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Recent Activation History
  const [history, setHistory] = useState<EocActivationRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  // History Row Actions (3-dots menu, View modal, Delete confirmation modal)
  const [openMenu, setOpenMenu] = useState<{
    record: EocActivationRecord;
    top: number;
    left: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [viewingRecord, setViewingRecord] = useState<EocActivationRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<EocActivationRecord | null>(null);
  const [isDeletingRecord, setIsDeletingRecord] = useState(false);

  // Toast Feedback
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    submessage?: string;
    variant: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (message: string, submessage?: string, variant: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ message, submessage, variant });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 4500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Tick live clock every second while Activation Modal is open
  useEffect(() => {
    if (!isActivateModalOpen) return;
    const interval = setInterval(() => {
      setLiveNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [isActivateModalOpen]);

  // Fetch EOC Activation History
  const fetchHistory = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('eoc_activations')
        .select('*')
        .order('activated_at', { ascending: false })
        .limit(10);

      if (!error && Array.isArray(data)) {
        setHistory(data as EocActivationRecord[]);
      }
    } catch (err) {
      console.warn('Could not fetch EOC history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (!active) return;
      await fetchHistory();
    };
    void load();

    const channel = supabase
      .channel(`eoc-settings-history-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'eoc_activations' },
        () => {
          if (active) void fetchHistory();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [fetchHistory]);

  // Dismiss Disaster Type Choices Card on outside click or Escape
  useEffect(() => {
    if (!isDisasterMenuOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        disasterMenuRef.current &&
        !disasterMenuRef.current.contains(e.target as Node)
      ) {
        setIsDisasterMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsDisasterMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isDisasterMenuOpen]);

  // Dismiss View side modal on Escape key
  useEffect(() => {
    if (!viewingRecord) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewingRecord(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingRecord]);

  // Dismiss portaled 3-dots menu on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!openMenu) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const handleDismiss = () => setOpenMenu(null);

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
  }, [openMenu]);

  const handleOpenRowMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    record: EocActivationRecord
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();

    setOpenMenu((prev) => {
      if (prev?.record.id === record.id) return null;
      const menuWidth = 156;
      const menuHeight = canManage ? 96 : 52;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < menuHeight + 12
          ? Math.max(8, rect.top - menuHeight - 6)
          : rect.bottom + 6;
      const left = Math.max(
        8,
        Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth)
      );
      return { record, top, left };
    });
  };

  const handleConfirmDeleteRecord = async () => {
    if (!deletingRecord || !canManage) return;
    setIsDeletingRecord(true);
    const target = deletingRecord;

    try {
      const { error } = await supabase
        .from('eoc_activations')
        .delete()
        .eq('id', target.id);

      if (error) throw new Error(error.message);

      setHistory((prev) => prev.filter((item) => item.id !== target.id));
      if (viewingRecord?.id === target.id) setViewingRecord(null);
      setDeletingRecord(null);

      if (target.is_active) {
        await refreshEocStatus();
        broadcastEocUpdate();
      }

      showToast(
        'Record Deleted',
        `EOC activation record (${target.disaster_type}) has been removed.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete activation record.';
      showToast('Delete Failed', msg, 'error');
    } finally {
      setIsDeletingRecord(false);
    }
  };

  const detectedOfficerName =
    profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Operations Officer';
  const detectedOfficerRole =
    profile?.work_position?.trim() || profile?.position_title || 'Duty Officer';

  // Strict stage progression action handler
  const handleStageAdvanceClick = () => {
    if (!canManage || isSubmitting) return;
    if (eocStage === 'standby') {
      setLiveNow(new Date());
      setDisasterTypePreset(DISASTER_TYPE_OPTIONS[0].value);
      setIsDisasterMenuOpen(false);
      setCustomDisasterType('');
      setDetailsMessage('');
      setFormError(null);
      setIsActivateModalOpen(true);
    } else if (eocStage === 'active') {
      setIsEndOperationModalOpen(true);
    } else if (eocStage === 'post_disaster') {
      setIsDeactivateModalOpen(true);
    }
  };

  // Dispatch Web Push notification via existing /api/announcements/notify route
  const dispatchAnnouncementPush = async (payload: {
    id?: string;
    title: string;
    description: string;
    createdBy?: string;
  }) => {
    try {
      await fetch('/api/announcements/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Web push dispatch skipped:', err);
    }
  };

  // Confirm EOC Activation
  const handleConfirmActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !user) return;
    setFormError(null);

    const finalDisasterType =
      disasterTypePreset === 'Other'
        ? customDisasterType.trim()
        : disasterTypePreset.trim();
    const trimmedDetails = detailsMessage.trim();

    if (!finalDisasterType) {
      setFormError('Please specify the Disaster Type.');
      return;
    }

    if (!trimmedDetails) {
      setFormError('Please enter the notification Details / Message before activating EOC.');
      return;
    }

    setIsSubmitting(true);
    const now = new Date();
    const dateIso = formatDateIsoLocal(now);
    const dateDisplay = formatDateDisplay(now);
    const timeDisplay = formatTimeDisplay(now);

    try {
      // 1. Publish activation bulletin into public.announcements (triggers Realtime + sound)
      const announcementTitle = `EOC ACTIVATED: ${finalDisasterType}`;
      const announcementDescription = [
        trimmedDetails,
        '',
        `Disaster Type: ${finalDisasterType}`,
        `Activated By: ${detectedOfficerName} (${detectedOfficerRole})`,
        `Activated At: ${dateDisplay}`,
        `Time Activated: ${timeDisplay}`,
      ].join('\n');

      const { data: annData, error: annError } = await supabase
        .from('announcements')
        .insert({
          title: announcementTitle,
          description: announcementDescription,
          created_by: user.id,
          created_by_name: detectedOfficerName,
        })
        .select('id')
        .single();

      if (annError) {
        console.warn('Could not create EOC activation announcement:', annError.message);
      }

      const announcementId = annData?.id ?? null;

      // 2. Safety: close any stale active row before inserting the new active record
      await supabase
        .from('eoc_activations')
        .update({
          is_active: false,
          stage: 'deactivated',
          deactivated_by: user.id,
          deactivated_by_name: detectedOfficerName,
          deactivated_at: now.toISOString(),
        })
        .eq('is_active', true);

      // 3. Insert Stage 1 (active) EOC activation record
      const { error: eocError } = await supabase.from('eoc_activations').insert({
        is_active: true,
        stage: 'active',
        disaster_type: finalDisasterType,
        details_message: trimmedDetails,
        activated_by: user.id,
        activated_by_name: detectedOfficerName,
        activated_date: dateIso,
        activated_time: timeDisplay,
        activated_at: now.toISOString(),
        activation_announcement_id: announcementId,
      });

      if (eocError) {
        throw new Error(eocError.message);
      }

      // 4. Fire Web Push notification to all subscribed personnel
      void dispatchAnnouncementPush({
        id: announcementId || undefined,
        title: announcementTitle,
        description: announcementDescription,
        createdBy: user.id,
      });

      // 5. Refresh global EOC state + broadcast to other tabs
      await Promise.all([refreshEocStatus(), fetchHistory()]);
      broadcastEocUpdate();

      setIsActivateModalOpen(false);
      showToast(
        'EOC Activated & Personnel Notified',
        `Emergency Operation Command is now ACTIVE for ${finalDisasterType}. EOC Management is now visible in the navbar.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to activate EOC.';
      setFormError(msg);
      showToast('Activation Failed', msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stage 1 -> Stage 2: End Operation & Enter Post-Disaster / RDANA Phase (Confirmation-Only)
  const handleConfirmEndOperation = async () => {
    if (!canManage || !user || !activeEoc || eocStage !== 'active') return;
    setIsSubmitting(true);

    const now = new Date();
    const dateDisplay = formatDateDisplay(now);
    const timeDisplay = formatTimeDisplay(now);

    try {
      // 1. Publish Post-Disaster transition bulletin into public.announcements
      const postTitle = `EOC POST-DISASTER PHASE: ${activeEoc.disaster_type}`;
      const postDescription = [
        `Active disaster response for ${activeEoc.disaster_type} has ended. Emergency Operation Command is now in the Post-Disaster phase so personnel can complete RDANA and post-disaster records.`,
        '',
        `Transitioned By: ${detectedOfficerName} (${detectedOfficerRole})`,
        `Date: ${dateDisplay}`,
        `Time: ${timeDisplay}`,
      ].join('\n');

      const { data: annData, error: annError } = await supabase
        .from('announcements')
        .insert({
          title: postTitle,
          description: postDescription,
          created_by: user.id,
          created_by_name: detectedOfficerName,
        })
        .select('id')
        .single();

      if (annError) {
        console.warn('Could not create EOC post-disaster announcement:', annError.message);
      }

      const postAnnouncementId = annData?.id ?? null;

      // 2. Transition record to Stage 2 ('post_disaster') while keeping is_active = true
      const { error: updateErr } = await supabase
        .from('eoc_activations')
        .update({
          is_active: true,
          stage: 'post_disaster',
          ended_by: user.id,
          ended_by_name: detectedOfficerName,
          ended_at: now.toISOString(),
          post_disaster_announcement_id: postAnnouncementId,
        })
        .eq('id', activeEoc.id);

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      // 3. Dispatch Web Push for Post-Disaster notice
      void dispatchAnnouncementPush({
        id: postAnnouncementId || undefined,
        title: postTitle,
        description: postDescription,
        createdBy: user.id,
      });

      // 4. Refresh global EOC state + broadcast
      await Promise.all([refreshEocStatus(), fetchHistory()]);
      broadcastEocUpdate();

      setIsEndOperationModalOpen(false);
      showToast(
        'Moved to Post-Disaster Phase',
        'Acute response ended. EOC Management remains accessible (POST) for RDANA & post-disaster data.'
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to move EOC to Post-Disaster phase.';
      showToast('Transition Failed', msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stage 2 -> Stage 3: Confirm EOC Fully Deactivated (Requires EOC Completed + Code White + RDANA Archived)
  const handleConfirmDeactivate = async () => {
    if (!canManage || !user || !activeEoc || eocStage !== 'post_disaster') return;
    if (isLoadingDeactivationChecks) {
      showToast(
        'Checking Requirements',
        'Please wait while live EOC Management and RDANA records finish loading.',
        'error'
      );
      return;
    }
    if (!deactivationCheck.isValid) {
      showToast(
        'Deactivation Invalid',
        !deactivationCheck.hasRecords
          ? 'At least one disaster record must be logged, Completed, set to Code White, and have its RDANA archived before deactivating.'
          : 'Ensure all EOC Management records are Completed, set to Code White, and have archived RDANA reports before deactivating.',
        'error'
      );
      return;
    }
    setIsSubmitting(true);

    const now = new Date();
    const dateDisplay = formatDateDisplay(now);
    const timeDisplay = formatTimeDisplay(now);

    try {
      // 1. Publish stand-down notice into public.announcements (notifies all users)
      const standDownTitle = `EOC FULLY DEACTIVATED: ${activeEoc.disaster_type}`;
      const standDownDescription = [
        `Emergency Operation Command for ${activeEoc.disaster_type} has been fully deactivated and closed.`,
        '',
        `Deactivated By: ${detectedOfficerName} (${detectedOfficerRole})`,
        `Date: ${dateDisplay}`,
        `Time: ${timeDisplay}`,
      ].join('\n');

      const { data: annData, error: annError } = await supabase
        .from('announcements')
        .insert({
          title: standDownTitle,
          description: standDownDescription,
          created_by: user.id,
          created_by_name: detectedOfficerName,
        })
        .select('id')
        .single();

      if (annError) {
        console.warn('Could not create EOC deactivation announcement:', annError.message);
      }

      const deactivationAnnouncementId = annData?.id ?? null;

      // 2. Mark EOC record as Stage 3 ('deactivated') & is_active = false
      const { error: updateErr } = await supabase
        .from('eoc_activations')
        .update({
          is_active: false,
          stage: 'deactivated',
          deactivated_by: user.id,
          deactivated_by_name: detectedOfficerName,
          deactivated_at: now.toISOString(),
          deactivation_announcement_id: deactivationAnnouncementId,
        })
        .eq('id', activeEoc.id);

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      // 3. Dispatch Web Push for deactivation notice
      void dispatchAnnouncementPush({
        id: deactivationAnnouncementId || undefined,
        title: standDownTitle,
        description: standDownDescription,
        createdBy: user.id,
      });

      // 4. Refresh global EOC state + broadcast
      await Promise.all([refreshEocStatus(), fetchHistory()]);
      broadcastEocUpdate();

      setIsDeactivateModalOpen(false);
      showToast(
        'EOC Fully Deactivated',
        'Personnel have been notified and EOC Management has been hidden from the navbar.'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to deactivate EOC.';
      showToast('Deactivation Failed', msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayoutShell
      title="EOC Activation"
      subtitle="Emergency Operation Command Activation Control"
      screen="Settings"
    >
      <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
        {/* Back Link + Header */}
        <div className="space-y-3">
          <Link
            href="/settings"
            className={`inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${
              isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-[#505F76] hover:text-[#004AC6]'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Settings</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Siren className="w-6 h-6" />
              </div>
              <div>
                <h1
                  className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                    isDark ? 'text-white' : 'text-[#1E293B]'
                  }`}
                >
                  Emergency Operation Command (EOC) Activation
                </h1>
                <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-[#505F76]'}`}>
                  Toggle EOC status to alert all personnel via official announcements and unlock EOC Management in the navbar.
                </p>
              </div>
            </div>
          </div>
        </div>

        {viewOnly && (
          <ViewOnlyNotice
            screen="Settings"
            message="You have read-only access to EOC Activation controls."
          />
        )}

        {/* 1. MAIN 3-STAGE EOC LIFECYCLE CARD (Default Card Surface for Readability) */}
        <div
          className={`rounded-3xl border p-6 sm:p-7 shadow-sm transition-colors ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#E2E8F0]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  eocStage === 'active'
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/25'
                    : eocStage === 'post_disaster'
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                    : isDark
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {eocStage === 'post_disaster' ? (
                  <ClipboardCheck className="w-6 h-6" />
                ) : (
                  <Power className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2
                    className={`text-lg font-extrabold ${
                      isDark ? 'text-white' : 'text-[#1E293B]'
                    }`}
                  >
                    EOC Command Status
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                      eocStage === 'active'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                        : eocStage === 'post_disaster'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        : isDark
                        ? 'bg-slate-800 text-slate-300 border-slate-700'
                        : 'bg-slate-100 text-[#505F76] border-slate-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        eocStage === 'active'
                          ? 'bg-rose-500 animate-pulse'
                          : eocStage === 'post_disaster'
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                      }`}
                    />
                    {eocStage === 'active'
                      ? 'Stage 1 · EOC Active'
                      : eocStage === 'post_disaster'
                      ? 'Stage 2 · Post-Disaster'
                      : 'Standby'}
                  </span>
                </div>
                <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-300' : 'text-[#505F76]'}`}>
                  {eocStage === 'active'
                    ? 'Emergency Operation Command is currently active. End active response to enter the Post-Disaster phase for RDANA & data consolidation.'
                    : eocStage === 'post_disaster'
                    ? 'Acute response has ended. EOC Management remains open (POST) so personnel can finalize post-disaster & RDANA records before full deactivation.'
                    : 'Flip the switch to open the activation notification form, alert all personnel, and reveal EOC Management in the navbar.'}
                </p>
              </div>
            </div>

            {/* Strict 3-Stage Action Control */}
            <div className="flex items-center gap-3 shrink-0">
              {eocStage === 'standby' ? (
                <>
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isDark ? 'text-slate-400' : 'text-[#64748B]'
                    }`}
                  >
                    Inactive
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={false}
                    aria-label="Activate EOC"
                    disabled={!canManage || isSubmitting}
                    onClick={handleStageAdvanceClick}
                    className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full p-1 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#004AC6] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isDark ? 'bg-slate-700' : 'bg-slate-300'
                    }`}
                  >
                    <span className="inline-block h-7 w-7 transform rounded-full bg-white shadow-md transition-transform duration-200 translate-x-0" />
                  </button>
                </>
              ) : eocStage === 'active' ? (
                <button
                  type="button"
                  disabled={!canManage || isSubmitting}
                  onClick={handleStageAdvanceClick}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>End Operation (Post-Disaster)</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canManage || isSubmitting}
                  onClick={handleStageAdvanceClick}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                >
                  <Power className="w-4 h-4" />
                  <span>Fully Deactivate EOC</span>
                </button>
              )}
            </div>
          </div>

          {/* 3-Stage Lifecycle Progress Bar */}
          <EocLifecycleProgress eocStage={eocStage} isDark={isDark} />

          {/* Active / Post-Disaster EOC Live Details Panel */}
          {isEocActive && activeEoc && (
            <div
              className={`mt-6 pt-5 border-t grid grid-cols-1 md:grid-cols-3 gap-4 ${
                isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
              }`}
            >
              <div
                className={`rounded-2xl p-4 border ${
                  isDark
                    ? 'bg-slate-900/70 border-slate-800'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <p
                  className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isPostDisaster ? 'text-amber-600 dark:text-amber-400' : 'text-rose-500'
                  }`}
                >
                  Disaster Type
                </p>
                <p
                  className={`text-sm font-extrabold ${
                    isDark ? 'text-white' : 'text-[#1E293B]'
                  }`}
                >
                  {activeEoc.disaster_type}
                </p>
              </div>

              <div
                className={`rounded-2xl p-4 border ${
                  isDark
                    ? 'bg-slate-900/70 border-slate-800'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Activated By
                </p>
                <p
                  className={`text-sm font-bold ${
                    isDark ? 'text-slate-100' : 'text-[#1E293B]'
                  }`}
                >
                  {activeEoc.activated_by_name}
                </p>
              </div>

              <div
                className={`rounded-2xl p-4 border ${
                  isDark
                    ? 'bg-slate-900/70 border-slate-800'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {isPostDisaster && activeEoc.ended_at
                    ? 'Operation Ended (Post-Disaster)'
                    : 'Activated At & Time'}
                </p>
                <p
                  className={`text-sm font-bold ${
                    isDark ? 'text-slate-100' : 'text-[#1E293B]'
                  }`}
                >
                  {isPostDisaster && activeEoc.ended_at
                    ? formatTimestamp(activeEoc.ended_at)
                    : `${activeEoc.activated_date} · ${activeEoc.activated_time}`}
                </p>
              </div>

              <div
                className={`md:col-span-3 rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isDark
                    ? 'bg-slate-900/70 border-slate-800'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Activation Details / Message
                  </p>
                  <p
                    className={`text-sm leading-relaxed whitespace-pre-wrap ${
                      isDark ? 'text-slate-200' : 'text-[#334155]'
                    }`}
                  >
                    {activeEoc.details_message}
                  </p>
                </div>

                <Link
                  href="/eoc-management"
                  className={`shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-white text-xs font-bold shadow-sm transition-colors ${
                    isPostDisaster
                      ? 'bg-amber-500 hover:bg-amber-600'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <span>Open EOC Management</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Stage 2 Deactivation Readiness Checklist */}
              {isPostDisaster && (
                <div
                  className={`md:col-span-3 rounded-2xl p-4 border space-y-3 ${
                    deactivationCheck.isValid
                      ? isDark
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-emerald-50/70 border-emerald-200'
                      : isDark
                      ? 'bg-rose-500/10 border-rose-500/30'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {deactivationCheck.isValid ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span
                        className={`text-xs font-extrabold uppercase tracking-wider ${
                          deactivationCheck.isValid
                            ? isDark
                              ? 'text-emerald-300'
                              : 'text-emerald-800'
                            : isDark
                            ? 'text-rose-300'
                            : 'text-rose-800'
                        }`}
                      >
                        {deactivationCheck.isValid
                          ? 'Ready for Full Deactivation'
                          : 'Deactivation Requirements Incomplete'}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${
                        isDark ? 'text-slate-400' : 'text-[#505F76]'
                      }`}
                    >
                      All 3 checks must pass before Fully Deactivating EOC
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Check 1: Status Completed */}
                    <div
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        isDark
                          ? 'bg-[#0F172A] border-[#1E293B]'
                          : 'bg-white border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {deactivationCheck.allCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold">
                            EOC Status: Completed
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              isDark ? 'text-slate-400' : 'text-[#505F76]'
                            }`}
                          >
                            {isLoadingDeactivationChecks
                              ? 'Checking EOC Management records...'
                              : !deactivationCheck.hasRecords
                              ? 'No disaster record logged yet'
                              : deactivationCheck.allCompleted
                              ? 'All EOC operations marked Completed'
                              : `${deactivationCheck.uncompletedRecords.length} record(s) still Ongoing`}
                          </p>
                        </div>
                      </div>
                      {!deactivationCheck.allCompleted && (
                        <Link
                          href="/eoc-management"
                          className="text-[11px] font-bold text-[#004AC6] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Update in EOC Management</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    {/* Check 2: Alert Code White */}
                    <div
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        isDark
                          ? 'bg-[#0F172A] border-[#1E293B]'
                          : 'bg-white border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {deactivationCheck.allCodeWhite ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold">
                            Alert Code: Code White
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              isDark ? 'text-slate-400' : 'text-[#505F76]'
                            }`}
                          >
                            {isLoadingDeactivationChecks
                              ? 'Checking Alert Codes...'
                              : !deactivationCheck.hasRecords
                              ? 'No disaster record logged yet'
                              : deactivationCheck.allCodeWhite
                              ? 'All records downgraded to Code White'
                              : `${deactivationCheck.nonWhiteRecords.length} record(s) not on Code White`}
                          </p>
                        </div>
                      </div>
                      {!deactivationCheck.allCodeWhite && (
                        <Link
                          href="/eoc-management"
                          className="text-[11px] font-bold text-[#004AC6] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Downgrade Alert Code</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    {/* Check 3: RDANA Archived */}
                    <div
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        isDark
                          ? 'bg-[#0F172A] border-[#1E293B]'
                          : 'bg-white border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {deactivationCheck.allRdanaArchived ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Archive className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold">
                            RDANA File Archived
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              isDark ? 'text-slate-400' : 'text-[#505F76]'
                            }`}
                          >
                            {isLoadingDeactivationChecks
                              ? 'Checking RDANA archives...'
                              : !deactivationCheck.hasRecords
                              ? 'Add & archive RDANA report first'
                              : deactivationCheck.allRdanaArchived
                              ? 'All RDANA reports saved to archive'
                              : `${deactivationCheck.unarchivedRdanaRecords.length} RDANA report(s) not archived yet`}
                          </p>
                        </div>
                      </div>
                      {!deactivationCheck.allRdanaArchived && (
                        <Link
                          href={
                            deactivationCheck.unarchivedRdanaRecords[0]
                              ? `/eoc-management/rdana?disasterId=${encodeURIComponent(
                                  deactivationCheck.unarchivedRdanaRecords[0].id
                                )}`
                              : '/eoc-management/rdana'
                          }
                          className="text-[11px] font-bold text-[#004AC6] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Archive RDANA File</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. RECENT EOC ACTIVATION HISTORY */}
        <div
          className={`rounded-3xl border shadow-xs overflow-hidden ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#E2E8F0]'
          }`}
        >
          <div
            className={`px-6 py-4 border-b flex items-center gap-3 ${
              isDark
                ? 'border-[#1E293B] bg-slate-900/50'
                : 'border-[#E2E8F0] bg-[#F8FAFC]/80'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3
                className={`text-sm sm:text-base font-bold ${
                  isDark ? 'text-white' : 'text-[#1E293B]'
                }`}
              >
                Activation Audit History
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
                Recent Emergency Operation Command activations and stand-downs
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                    isDark
                      ? 'border-[#1E293B] bg-slate-900/30 text-slate-400'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-4">Disaster Type</th>
                  <th className="py-3 px-4">Activated By</th>
                  <th className="py-3 px-4">Activated At</th>
                  <th className="py-3 px-4">Deactivated At</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y text-xs sm:text-sm ${
                  isDark ? 'divide-[#1E293B]' : 'divide-[#E2E8F0]/80'
                }`}
              >
                {isLoadingHistory ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                      Loading activation history...
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No EOC activations recorded yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => {
                    const rowStage = resolveEocRecordStage(item);
                    return (
                    <tr
                      key={item.id}
                      onClick={() => setViewingRecord(item)}
                      className={`transition-colors cursor-pointer ${
                        isDark ? 'hover:bg-slate-800/40' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            rowStage === 'active'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : rowStage === 'post_disaster'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : isDark
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-slate-100 text-[#505F76]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              rowStage === 'active'
                                ? 'bg-rose-500 animate-pulse'
                                : rowStage === 'post_disaster'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {rowStage === 'active'
                            ? 'Active'
                            : rowStage === 'post_disaster'
                            ? 'Post-Disaster'
                            : 'Fully Deactivated'}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 font-bold ${
                          isDark ? 'text-slate-100' : 'text-[#1E293B]'
                        }`}
                      >
                        {item.disaster_type}
                      </td>
                      <td
                        className={`py-3.5 px-4 ${
                          isDark ? 'text-slate-300' : 'text-[#505F76]'
                        }`}
                      >
                        {item.activated_by_name}
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap ${
                          isDark ? 'text-slate-300' : 'text-[#505F76]'
                        }`}
                      >
                        {formatTimestamp(item.activated_at)}
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap ${
                          isDark ? 'text-slate-400' : 'text-[#64748B]'
                        }`}
                      >
                        {item.deactivated_at ? (
                          <span>
                            {formatTimestamp(item.deactivated_at)}
                            {item.deactivated_by_name
                              ? ` (${item.deactivated_by_name})`
                              : ''}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => handleOpenRowMenu(e, item)}
                          aria-label={`Actions for ${item.disaster_type}`}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
                            openMenu?.record.id === item.id
                              ? isDark
                                ? 'bg-slate-700 text-white'
                                : 'bg-slate-200 text-[#1E293B]'
                              : isDark
                              ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                              : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
                          }`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PRE-ACTIVATION NOTIFICATION FORM MODAL (Toggle OFF -> ON)             */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {isActivateModalOpen && (
          <div
            className="fixed inset-0 z-[9985] flex items-center justify-center p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="activate-eoc-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={isSubmitting ? undefined : () => setIsActivateModalOpen(false)}
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className={`relative z-10 w-full max-w-xl rounded-3xl shadow-2xl border overflow-hidden ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                  : 'bg-white border-[#E2E8F0] text-[#1E293B]'
              }`}
            >
              {/* Modal Header */}
              <div
                className={`px-6 py-4 border-b flex items-center justify-between gap-3 ${
                  isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Siren className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="activate-eoc-title" className="text-base font-extrabold">
                      Activate Emergency Operation Command
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
                      Complete the notification details before activating EOC
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsActivateModalOpen(false)}
                  aria-label="Close modal"
                  className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmActivate} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* AUTO-FETCHED METADATA SECTION */}
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isDark
                      ? 'bg-slate-900/70 border-slate-800'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-slate-400' : 'text-[#64748B]'
                    }`}
                  >
                    Auto-Fetched Activation Metadata
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                        <User className="w-3 h-3" />
                        Activated By
                      </span>
                      <p className="text-xs font-bold truncate">{detectedOfficerName}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                        <Calendar className="w-3 h-3" />
                        Activated At
                      </span>
                      <p className="text-xs font-bold">{formatDateDisplay(liveNow)}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                        <Clock className="w-3 h-3" />
                        Time Activated
                      </span>
                      <p className="text-xs font-bold tabular-nums">
                        {formatTimeDisplay(liveNow)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* MANUAL INPUTS SECTION */}
                <div className="space-y-4">
                  {/* Disaster Type — Styled Choices Card Selector */}
                  <div ref={disasterMenuRef} className="flex flex-col gap-1.5 relative">
                    <label
                      htmlFor="eoc-disaster-type-btn"
                      className={`text-xs font-bold ${
                        isDark ? 'text-slate-300' : 'text-[#505F76]'
                      }`}
                    >
                      Disaster Type <span className="text-rose-500">*</span>
                    </label>

                    {(() => {
                      const activeOption =
                        DISASTER_TYPE_OPTIONS.find(
                          (opt) => opt.value === disasterTypePreset
                        ) ?? DISASTER_TYPE_OPTIONS[0];
                      const ActiveIcon = activeOption.icon;

                      return (
                        <>
                          <button
                            id="eoc-disaster-type-btn"
                            type="button"
                            aria-haspopup="listbox"
                            aria-expanded={isDisasterMenuOpen}
                            onClick={() => setIsDisasterMenuOpen((prev) => !prev)}
                            className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left border transition-all cursor-pointer ${
                              isDisasterMenuOpen
                                ? isDark
                                  ? 'bg-slate-900 border-rose-500 ring-2 ring-rose-500/20'
                                  : 'bg-white border-rose-500 ring-2 ring-rose-500/15 shadow-xs'
                                : isDark
                                ? 'bg-slate-900 border-slate-700 hover:border-slate-600'
                                : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activeOption.badgeClass}`}
                              >
                                <ActiveIcon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-sm font-bold truncate ${
                                      isDark ? 'text-white' : 'text-[#1E293B]'
                                    }`}
                                  >
                                    {activeOption.label}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${activeOption.badgeClass}`}
                                  >
                                    {activeOption.badge}
                                  </span>
                                </div>
                                <p
                                  className={`text-[11px] truncate ${
                                    isDark ? 'text-slate-400' : 'text-[#64748B]'
                                  }`}
                                >
                                  {activeOption.subtitle}
                                </p>
                              </div>
                            </div>

                            <motion.span
                              animate={{ rotate: isDisasterMenuOpen ? 180 : 0 }}
                              transition={{ duration: 0.2 }}
                              className="text-slate-400 shrink-0"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </motion.span>
                          </button>

                          {/* Styled Floating Choices Card */}
                          <AnimatePresence>
                            {isDisasterMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                                role="listbox"
                                aria-label="Disaster Type Options"
                                className={`absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border shadow-2xl p-2.5 max-h-72 overflow-y-auto overscroll-contain ${
                                  isDark
                                    ? 'bg-[#0B1220] border-[#1E293B]'
                                    : 'bg-white border-[#E2E8F0]'
                                }`}
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {DISASTER_TYPE_OPTIONS.map((opt) => {
                                    const OptIcon = opt.icon;
                                    const isSelected = opt.value === disasterTypePreset;

                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => {
                                          setDisasterTypePreset(opt.value);
                                          setIsDisasterMenuOpen(false);
                                        }}
                                        className={`group flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                          isSelected
                                            ? isDark
                                              ? 'bg-rose-500/15 border-rose-500/50 text-white shadow-xs'
                                              : 'bg-rose-50 border-rose-300 text-[#1E293B] shadow-2xs'
                                            : isDark
                                            ? 'bg-slate-900/60 border-transparent hover:bg-slate-800/80 hover:border-slate-700 text-slate-200'
                                            : 'bg-[#F8FAFC] border-transparent hover:bg-slate-100/90 hover:border-[#E2E8F0] text-[#1E293B]'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <div
                                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${opt.badgeClass}`}
                                          >
                                            <OptIcon className="w-4 h-4" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-xs font-bold truncate">
                                              {opt.label}
                                            </p>
                                            <p
                                              className={`text-[10px] truncate ${
                                                isDark ? 'text-slate-400' : 'text-[#64748B]'
                                              }`}
                                            >
                                              {opt.subtitle}
                                            </p>
                                          </div>
                                        </div>

                                        {isSelected && (
                                          <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
                                            <Check className="w-3 h-3 stroke-[2.5]" />
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </>
                      );
                    })()}

                    {disasterTypePreset === 'Other' && (
                      <input
                        type="text"
                        required
                        value={customDisasterType}
                        onChange={(e) => setCustomDisasterType(e.target.value)}
                        placeholder="Specify disaster or emergency type..."
                        className={`mt-2 w-full rounded-full py-2.5 px-4 text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-rose-500/20 ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-rose-500'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-rose-500 focus:bg-white'
                        }`}
                      />
                    )}
                  </div>

                  {/* Details / Message */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="eoc-details-message"
                      className={`text-xs font-bold ${
                        isDark ? 'text-slate-300' : 'text-[#505F76]'
                      }`}
                    >
                      Details / Message <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                      <textarea
                        id="eoc-details-message"
                        required
                        rows={4}
                        value={detailsMessage}
                        onChange={(e) => setDetailsMessage(e.target.value)}
                        placeholder="Enter EOC activation directive, alert level, reporting instructions, or situational details to notify all users..."
                        className={`w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm border transition-all resize-none focus:outline-none focus:ring-2 focus:ring-rose-500/20 ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-rose-500'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-rose-500 focus:bg-white'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsActivateModalOpen(false)}
                    className={`px-4 py-2.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      isDark
                        ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                        : 'border-[#E2E8F0] text-[#505F76] hover:bg-slate-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Siren className="w-3.5 h-3.5" />
                    )}
                    <span>Activate EOC &amp; Notify Users</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* STAGE 1 -> STAGE 2: END OPERATION (POST-DISASTER) CONFIRMATION MODAL  */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {isEndOperationModalOpen && (
          <div
            className="fixed inset-0 z-[9985] flex items-center justify-center p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-operation-eoc-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={isSubmitting ? undefined : () => setIsEndOperationModalOpen(false)}
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative z-10 w-full max-w-sm rounded-3xl shadow-2xl border p-6 text-center space-y-4 ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                  : 'bg-white border-[#E2E8F0] text-[#1E293B]'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-500 flex items-center justify-center">
                <ClipboardCheck className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 id="end-operation-eoc-title" className="text-base font-extrabold">
                  Move to Post-Disaster Phase?
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isDark ? 'text-slate-400' : 'text-[#505F76]'
                  }`}
                >
                  Confirm ending active emergency response
                  {activeEoc?.disaster_type ? ` (${activeEoc.disaster_type})` : ''}. Personnel will be notified and{' '}
                  <span className="font-bold">EOC Management (POST)</span> will stay open so post-disaster &amp; RDANA data can be completed.
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsEndOperationModalOpen(false)}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-[#E2E8F0] text-[#505F76] hover:bg-slate-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmEndOperation}
                  className="flex-1 py-2.5 px-4 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Post-Disaster</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* STAGE 2 -> STAGE 3: FULLY DEACTIVATE EOC CONFIRMATION MODAL           */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {isDeactivateModalOpen && (
          <div
            className="fixed inset-0 z-[9985] flex items-center justify-center p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-eoc-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={isSubmitting ? undefined : () => setIsDeactivateModalOpen(false)}
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative z-10 w-full max-w-md rounded-3xl shadow-2xl border p-6 space-y-4 ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                  : 'bg-white border-[#E2E8F0] text-[#1E293B]'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/25 text-rose-500 flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <div className="space-y-1.5 text-center">
                <h3 id="deactivate-eoc-title" className="text-base font-extrabold">
                  {isLoadingDeactivationChecks
                    ? 'Verifying Deactivation Readiness...'
                    : deactivationCheck.isValid
                    ? 'Fully Deactivate EOC?'
                    : 'Deactivation Invalid'}
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isDark ? 'text-slate-400' : 'text-[#505F76]'
                  }`}
                >
                  {isLoadingDeactivationChecks
                    ? 'Loading live EOC Management records and RDANA archive status from the database...'
                    : deactivationCheck.isValid
                    ? `Confirm fully deactivating Emergency Operation Command${
                        activeEoc?.disaster_type
                          ? ` (${activeEoc.disaster_type})`
                          : ''
                      }. All EOC statuses, Code White alerts, and archived RDANA files have been verified.`
                    : !deactivationCheck.hasRecords
                    ? 'No disaster record is logged for this EOC activation yet. Log and complete at least one disaster with Code White and an archived RDANA report before deactivating.'
                    : 'EOC cannot be fully deactivated yet. Resolve the following requirements before proceeding:'}
                </p>
              </div>

              {/* Validation Breakdown inside Modal */}
              <div
                className={`rounded-2xl border p-3.5 space-y-2.5 text-left ${
                  isDark
                    ? 'bg-slate-900/70 border-[#1E293B]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-start gap-2.5 text-xs">
                  {isLoadingDeactivationChecks ? (
                    <Loader2 className="w-4 h-4 text-sky-500 animate-spin shrink-0 mt-0.5" />
                  ) : deactivationCheck.allCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold">EOC Management Status is Completed</p>
                    {!isLoadingDeactivationChecks && !deactivationCheck.allCompleted && (
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isDark ? 'text-rose-300' : 'text-rose-700'
                        }`}
                      >
                        {!deactivationCheck.hasRecords
                          ? 'Invalid: No disaster record logged in EOC Management yet.'
                          : `Invalid: ${deactivationCheck.uncompletedRecords
                              .map((r) => r.codeName)
                              .join(', ')} not marked Completed.`}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs">
                  {isLoadingDeactivationChecks ? (
                    <Loader2 className="w-4 h-4 text-sky-500 animate-spin shrink-0 mt-0.5" />
                  ) : deactivationCheck.allCodeWhite ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold">EOC Alert Code is Code White</p>
                    {!isLoadingDeactivationChecks && !deactivationCheck.allCodeWhite && (
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isDark ? 'text-rose-300' : 'text-rose-700'
                        }`}
                      >
                        {!deactivationCheck.hasRecords
                          ? 'Invalid: No disaster record logged in EOC Management yet.'
                          : `Invalid: ${deactivationCheck.nonWhiteRecords
                              .map((r) => `${r.codeName} (${r.alertCode})`)
                              .join(', ')} not set to Code White.`}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs">
                  {isLoadingDeactivationChecks ? (
                    <Loader2 className="w-4 h-4 text-sky-500 animate-spin shrink-0 mt-0.5" />
                  ) : deactivationCheck.allRdanaArchived ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold">RDANA File is Saved to Archive</p>
                    {!isLoadingDeactivationChecks && !deactivationCheck.allRdanaArchived && (
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isDark ? 'text-rose-300' : 'text-rose-700'
                        }`}
                      >
                        {!deactivationCheck.hasRecords
                          ? 'Invalid: No disaster record logged with an archived RDANA yet.'
                          : `Invalid: ${
                              deactivationCheck.unarchivedRdanaRecords.length > 0
                                ? deactivationCheck.unarchivedRdanaRecords
                                    .map((r) => r.codeName)
                                    .join(', ')
                                : 'RDANA report'
                            } not archived yet.`}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsDeactivateModalOpen(false)}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-[#E2E8F0] text-[#505F76] hover:bg-slate-100'
                  }`}
                >
                  {deactivationCheck.isValid ? 'Cancel' : 'Close'}
                </button>
                {isLoadingDeactivationChecks ? (
                  <button
                    type="button"
                    disabled
                    className="flex-1 py-2.5 px-4 rounded-full bg-slate-500/40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 opacity-70 cursor-not-allowed"
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking...</span>
                  </button>
                ) : deactivationCheck.isValid ? (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmDeactivate}
                    className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Fully Deactivate</span>
                  </button>
                ) : (
                  <Link
                    href={
                      !deactivationCheck.hasRecords ||
                      !deactivationCheck.allCompleted ||
                      !deactivationCheck.allCodeWhite
                        ? '/eoc-management'
                        : deactivationCheck.unarchivedRdanaRecords[0]
                        ? `/eoc-management/rdana?disasterId=${encodeURIComponent(
                            deactivationCheck.unarchivedRdanaRecords[0].id
                          )}`
                        : '/eoc-management/rdana'
                    }
                    onClick={() => setIsDeactivateModalOpen(false)}
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#004AC6] hover:bg-[#003594] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Resolve Issues</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PORTALED 3-DOTS ROW ACTION MENU */}
      {openMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: openMenu.top, left: openMenu.left, width: 156 }}
            className={`fixed z-[9970] rounded-2xl border shadow-2xl p-1.5 backdrop-blur-xl ${
              isDark
                ? 'bg-[#0F172A]/95 border-[#1E293B] text-slate-200'
                : 'bg-white/95 border-[#E2E8F0] text-[#1E293B]'
            }`}
            role="menu"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.record;
                setOpenMenu(null);
                setViewingRecord(target);
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                isDark
                  ? 'hover:bg-slate-800 text-slate-200'
                  : 'hover:bg-slate-100 text-[#1E293B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 text-[#004AC6]" />
              <span>View</span>
            </button>

            {canManage && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = openMenu.record;
                  setOpenMenu(null);
                  setDeletingRecord(target);
                }}
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-rose-500/15 text-rose-400'
                    : 'hover:bg-rose-50 text-rose-600'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>,
          document.body
        )}

      {/* VIEW ACTIVATION RECORD SIDE MODAL */}
      <AnimatePresence>
        {viewingRecord && (
          <div
            className="fixed inset-0 z-[9985] flex justify-end print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-eoc-record-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setViewingRecord(null)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className={`relative z-10 w-full max-w-md h-full flex flex-col shadow-2xl border-l ${
                isDark
                  ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
                  : 'bg-white border-[#E2E8F0] text-[#1E293B]'
              }`}
            >
              {/* Side Modal Header */}
              <div
                className={`px-5 sm:px-6 py-5 border-b flex items-start justify-between gap-3 ${
                  isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Siren className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    {(() => {
                      const stage = resolveEocRecordStage(viewingRecord);
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${
                            stage === 'active'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                              : stage === 'post_disaster'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                              : isDark
                              ? 'bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-slate-100 text-[#64748B] border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              stage === 'active'
                                ? 'bg-rose-500 animate-pulse'
                                : stage === 'post_disaster'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {stage === 'active'
                            ? 'Stage 1 · Active'
                            : stage === 'post_disaster'
                            ? 'Stage 2 · Post-Disaster'
                            : 'Stage 3 · Fully Deactivated'}
                        </span>
                      );
                    })()}
                    <h3
                      id="view-eoc-record-title"
                      className="text-lg font-extrabold tracking-tight truncate"
                    >
                      {viewingRecord.disaster_type}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  aria-label="Close side modal"
                  className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isDark
                      ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Side Modal Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                {/* Card 1: Activation Details */}
                <section
                  className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-500">
                    Activation Details
                  </p>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="flex items-start gap-3">
                      <User className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                          Activated By
                        </p>
                        <p className="font-semibold mt-0.5">
                          {viewingRecord.activated_by_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                          Activated Date &amp; Time
                        </p>
                        <p className="font-semibold mt-0.5">
                          {viewingRecord.activated_date} · {viewingRecord.activated_time}
                        </p>
                      </div>
                    </div>

                    {viewingRecord.ended_at && (
                      <div className="flex items-start gap-3 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                        <ClipboardCheck className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold uppercase tracking-wider text-[10px] text-amber-600 dark:text-amber-400">
                            Operation Ended (Post-Disaster)
                          </p>
                          <p className="font-semibold mt-0.5">
                            {formatTimestamp(viewingRecord.ended_at)}
                            {viewingRecord.ended_by_name
                              ? ` by ${viewingRecord.ended_by_name}`
                              : ''}
                          </p>
                        </div>
                      </div>
                    )}

                    {viewingRecord.deactivated_at && (
                      <div className="flex items-start gap-3 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                        <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                            Fully Deactivated
                          </p>
                          <p className="font-semibold mt-0.5">
                            {formatTimestamp(viewingRecord.deactivated_at)}
                            {viewingRecord.deactivated_by_name
                              ? ` by ${viewingRecord.deactivated_by_name}`
                              : ''}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Card 2: Notification Message */}
                <section
                  className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#004AC6]" />
                    <p className="font-bold uppercase tracking-wider text-[11px] text-slate-400">
                      Details / Message
                    </p>
                  </div>
                  <p
                    className={`text-sm leading-relaxed whitespace-pre-wrap ${
                      isDark ? 'text-slate-200' : 'text-[#334155]'
                    }`}
                  >
                    {viewingRecord.details_message}
                  </p>
                </section>
              </div>

              {/* Side Modal Footer */}
              <div
                className={`px-5 sm:px-6 py-4 border-t flex items-center gap-2.5 ${
                  isDark
                    ? 'border-[#1E293B] bg-[#0B1220]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingRecord;
                      setViewingRecord(null);
                      setDeletingRecord(target);
                    }}
                    className={`py-2.5 px-4 rounded-full text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isDark
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                        : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="flex-1 py-2.5 px-5 rounded-full bg-[#004AC6] hover:bg-[#003896] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE ACTIVATION RECORD CONFIRMATION MODAL */}
      <AnimatePresence>
        {deletingRecord && (
          <div
            className="fixed inset-0 z-[9990] flex items-center justify-center p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-eoc-record-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={isDeletingRecord ? undefined : () => setDeletingRecord(null)}
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative z-10 w-full max-w-sm rounded-3xl shadow-2xl border p-6 text-center space-y-4 ${
                isDark
                  ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                  : 'bg-white border-[#E2E8F0] text-[#1E293B]'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/25 text-rose-500 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>

              <div className="space-y-1.5">
                <h3 id="delete-eoc-record-title" className="text-base font-extrabold">
                  Delete Activation Record?
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isDark ? 'text-slate-400' : 'text-[#505F76]'
                  }`}
                >
                  Are you sure you want to delete the{' '}
                  <span className="font-bold text-rose-500">
                    {deletingRecord.disaster_type}
                  </span>{' '}
                  record from the EOC activation history?
                  {deletingRecord.is_active
                    ? ' Deleting an active record will also turn EOC off.'
                    : ''}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeletingRecord}
                  onClick={() => setDeletingRecord(null)}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-[#E2E8F0] text-[#505F76] hover:bg-slate-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingRecord}
                  onClick={handleConfirmDeleteRecord}
                  className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isDeletingRecord && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Delete</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-[9995] bg-[#1E293B] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 print:hidden"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                toast.variant === 'error'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {toast.variant === 'error' ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold">{toast.message}</p>
              {toast.submessage && (
                <p className="text-xs text-slate-300">{toast.submessage}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayoutShell>
  );
}
