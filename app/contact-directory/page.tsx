'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Users,
  MapPin,
  Building2,
  Plus,
  CheckCircle2,
  AlertCircle,
  BookUser,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppLayoutShell } from '@/components/nav-route';
import { PrimaryButton } from '@/components/button';
import { ViewOnlyNotice } from '@/components/auth';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase/client';
import {
  getCachedContactDirectoryData,
  hydrateContactDirectoryCacheFromStorage,
  patchCachedContactDirectoryData,
  setCachedContactDirectoryData,
} from '@/lib/cache/screen-data-cache';
import {
  AFFILIATED_CONTACT_SELECT,
  AffiliatedContactItem,
  CONTACT_PROFILE_SELECT,
  ContactFormValues,
  DeletingContactTarget,
  DirectoryTab,
  EditingContactTarget,
  LGU_CONTACT_SELECT,
  LguContactItem,
  ProfileContactItem,
  SelectedContactView,
  computeContactDirectorySignature,
} from './_components/types';
import { ContactTable } from './_components/contact-table';

// Lazy code-split modals & drawer so they are excluded from the initial route bundle
const ContactViewDrawer = dynamic(
  () => import('./_components/contact-view-drawer'),
  { ssr: false }
);
const ContactFormModal = dynamic(
  () =>
    import('./_components/contact-form-modal').then((mod) => mod.ContactFormModal),
  { ssr: false }
);
const ContactDeleteModal = dynamic(
  () =>
    import('./_components/contact-form-modal').then(
      (mod) => mod.ContactDeleteModal
    ),
  { ssr: false }
);

const DEFAULT_LGU_SUGGESTIONS = [
  'Cebu Provincial DRRMO',
  'Provincial Emergency Operations Center (EOC)',
];

const PROFILE_CONTACT_FIELDS = [
  'full_name',
  'work_position',
  'position_title',
  'mobile_number',
  'secondary_mobile_number',
  'email',
  'is_active',
  'avatar_url',
  'division',
] as const;

interface RealtimeProfilePayload {
  eventType?: string;
  new?: Record<string, unknown>;
  old?: Record<string, unknown>;
}

export default function ContactDirectoryPage() {
  const { user, profile, canWrite, isViewOnly } = useAuth();
  const { isDark } = useTheme();
  const canManage = canWrite('Contact Directory');
  const viewOnly = isViewOnly('Contact Directory');

  // 0ms synchronous SWR hydration from in-memory / sessionStorage cache
  const [initialCache] = useState(() => getCachedContactDirectoryData());

  const [activeTab, setActiveTab] = useState<DirectoryTab>(
    () => initialCache?.activeTab ?? 'profiles'
  );
  const [profiles, setProfiles] = useState<ProfileContactItem[]>(
    () => initialCache?.profiles ?? []
  );
  const [lguContacts, setLguContacts] = useState<LguContactItem[]>(
    () => initialCache?.lguContacts ?? []
  );
  const [affiliatedContacts, setAffiliatedContacts] = useState<AffiliatedContactItem[]>(
    () => initialCache?.affiliatedContacts ?? []
  );
  const [areaSuggestions, setAreaSuggestions] = useState<string[]>(
    () => initialCache?.areaSuggestions ?? DEFAULT_LGU_SUGGESTIONS
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCache);

  // Refs for signature diffing, in-flight deduplication, and heartbeat filtering
  const signatureRef = useRef<string>(initialCache?.signature ?? '');
  const profilesRef = useRef<ProfileContactItem[]>(initialCache?.profiles ?? []);
  const lguRef = useRef<LguContactItem[]>(initialCache?.lguContacts ?? []);
  const affiliatedRef = useRef<AffiliatedContactItem[]>(
    initialCache?.affiliatedContacts ?? []
  );
  const areaSuggestionsRef = useRef<string[]>(
    initialCache?.areaSuggestions ?? DEFAULT_LGU_SUGGESTIONS
  );
  const activeTabRef = useRef<DirectoryTab>(initialCache?.activeTab ?? 'profiles');
  const isFetchingFullRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals & Drawer State (track first-open flags so dynamic chunks download lazily)
  const [selectedContact, setSelectedContact] = useState<SelectedContactView | null>(
    null
  );
  const [editingTarget, setEditingTarget] = useState<EditingContactTarget | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<DeletingContactTarget | null>(
    null
  );
  const [hasOpenedDrawer, setHasOpenedDrawer] = useState(false);
  const [hasOpenedForm, setHasOpenedForm] = useState(false);
  const [hasOpenedDelete, setHasOpenedDelete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast State
  const [toast, setToast] = useState<{
    message: string;
    submessage?: string;
    variant: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (
      message: string,
      submessage?: string,
      variant: 'success' | 'error' = 'success'
    ) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ message, submessage, variant });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 4000);
    },
    []
  );

  // Clean up pending toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Commit unified dataset + write-through SWR cache only when signature changed
  const commitDirectoryState = useCallback(
    (
      nextProfiles: ProfileContactItem[],
      nextLgu: LguContactItem[],
      nextAffiliated: AffiliatedContactItem[],
      nextAreas: string[]
    ) => {
      const nextSig = computeContactDirectorySignature(
        nextProfiles,
        nextLgu,
        nextAffiliated
      );

      profilesRef.current = nextProfiles;
      lguRef.current = nextLgu;
      affiliatedRef.current = nextAffiliated;
      areaSuggestionsRef.current = nextAreas;

      if (nextSig !== signatureRef.current) {
        signatureRef.current = nextSig;
        setProfiles(nextProfiles);
        setLguContacts(nextLgu);
        setAffiliatedContacts(nextAffiliated);
      }

      setAreaSuggestions((prev) =>
        prev.length === nextAreas.length ? prev : nextAreas
      );

      setCachedContactDirectoryData({
        profiles: nextProfiles,
        lguContacts: nextLgu,
        affiliatedContacts: nextAffiliated,
        areaSuggestions: nextAreas,
        activeTab: activeTabRef.current,
        signature: nextSig,
        fetchedAt: Date.now(),
      });
    },
    []
  );

  // Full initial/SWR revalidation (skips re-fetching areas if already loaded in cache)
  const fetchAllDirectoryData = useCallback(async () => {
    if (isFetchingFullRef.current) return;
    isFetchingFullRef.current = true;

    try {
      const shouldFetchAreas =
        areaSuggestionsRef.current.length <= DEFAULT_LGU_SUGGESTIONS.length;

      const [profilesRes, lguRes, affiliatedRes, areasRes] = await Promise.all([
        supabase
          .from('profiles')
          .select(CONTACT_PROFILE_SELECT)
          .eq('is_active', true)
          .order('full_name', { ascending: true }),
        supabase
          .from('lgu_contacts')
          .select(LGU_CONTACT_SELECT)
          .order('municipality_city', { ascending: true }),
        supabase
          .from('affiliated_contacts')
          .select(AFFILIATED_CONTACT_SELECT)
          .order('company_division', { ascending: true }),
        shouldFetchAreas
          ? supabase
              .from('areas')
              .select('name')
              .eq('is_active', true)
              .order('name', { ascending: true })
          : Promise.resolve({ data: null, error: null }),
      ]);

      const nextProfiles =
        !profilesRes.error && Array.isArray(profilesRes.data)
          ? (profilesRes.data as ProfileContactItem[])
          : profilesRef.current;

      const nextLgu =
        !lguRes.error && Array.isArray(lguRes.data)
          ? (lguRes.data as LguContactItem[])
          : lguRef.current;

      const nextAffiliated =
        !affiliatedRes.error && Array.isArray(affiliatedRes.data)
          ? (affiliatedRes.data as AffiliatedContactItem[])
          : affiliatedRef.current;

      let nextAreas = areaSuggestionsRef.current;
      if (shouldFetchAreas && !areasRes.error && Array.isArray(areasRes.data)) {
        const names = areasRes.data
          .map((a) => (typeof a.name === 'string' ? a.name.trim() : ''))
          .filter(Boolean);
        nextAreas = Array.from(new Set([...DEFAULT_LGU_SUGGESTIONS, ...names]));
      }

      if (lguRes.error) {
        console.warn('Could not load lgu_contacts:', lguRes.error.message);
      }
      if (affiliatedRes.error) {
        console.warn('Could not load affiliated_contacts:', affiliatedRes.error.message);
      }

      commitDirectoryState(nextProfiles, nextLgu, nextAffiliated, nextAreas);
    } catch (err) {
      console.error('Error loading contact directory:', err);
    } finally {
      isFetchingFullRef.current = false;
      setIsLoading(false);
    }
  }, [commitDirectoryState]);

  // Targeted per-table refreshers for Realtime events (1 query instead of 4)
  const fetchProfilesOnly = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select(CONTACT_PROFILE_SELECT)
      .eq('is_active', true)
      .order('full_name', { ascending: true });

    if (!error && Array.isArray(data)) {
      commitDirectoryState(
        data as ProfileContactItem[],
        lguRef.current,
        affiliatedRef.current,
        areaSuggestionsRef.current
      );
    }
  }, [commitDirectoryState]);

  const fetchLguContactsOnly = useCallback(async () => {
    const { data, error } = await supabase
      .from('lgu_contacts')
      .select(LGU_CONTACT_SELECT)
      .order('municipality_city', { ascending: true });

    if (!error && Array.isArray(data)) {
      commitDirectoryState(
        profilesRef.current,
        data as LguContactItem[],
        affiliatedRef.current,
        areaSuggestionsRef.current
      );
    }
  }, [commitDirectoryState]);

  const fetchAffiliatedContactsOnly = useCallback(async () => {
    const { data, error } = await supabase
      .from('affiliated_contacts')
      .select(AFFILIATED_CONTACT_SELECT)
      .order('company_division', { ascending: true });

    if (!error && Array.isArray(data)) {
      commitDirectoryState(
        profilesRef.current,
        lguRef.current,
        data as AffiliatedContactItem[],
        areaSuggestionsRef.current
      );
    }
  }, [commitDirectoryState]);

  // Initial SWR revalidation + targeted debounced Supabase Realtime subscriptions
  useEffect(() => {
    let active = true;
    let lguTimer: ReturnType<typeof setTimeout> | null = null;
    let affiliatedTimer: ReturnType<typeof setTimeout> | null = null;
    let profilesTimer: ReturnType<typeof setTimeout> | null = null;

    const loadInitial = async () => {
      // Yield one microtask so first client paint matches SSR HTML cleanly,
      // then hydrate immediately from sessionStorage SWR cache (for F5 reloads)
      // before running background Supabase revalidation.
      await Promise.resolve();
      if (!active) return;

      if (!signatureRef.current) {
        const stored = hydrateContactDirectoryCacheFromStorage();
        if (stored) {
          signatureRef.current = stored.signature;
          profilesRef.current = stored.profiles;
          lguRef.current = stored.lguContacts;
          affiliatedRef.current = stored.affiliatedContacts;
          areaSuggestionsRef.current = stored.areaSuggestions;
          activeTabRef.current = stored.activeTab;
          setActiveTab(stored.activeTab);
          setProfiles(stored.profiles);
          setLguContacts(stored.lguContacts);
          setAffiliatedContacts(stored.affiliatedContacts);
          setAreaSuggestions(stored.areaSuggestions);
          setIsLoading(false);
        }
      }

      await fetchAllDirectoryData();
    };
    void loadInitial();

    const scheduleLguSync = () => {
      if (lguTimer) clearTimeout(lguTimer);
      lguTimer = setTimeout(() => {
        if (active) void fetchLguContactsOnly();
      }, 350);
    };

    const scheduleAffiliatedSync = () => {
      if (affiliatedTimer) clearTimeout(affiliatedTimer);
      affiliatedTimer = setTimeout(() => {
        if (active) void fetchAffiliatedContactsOnly();
      }, 350);
    };

    const scheduleProfilesSync = (payload: RealtimeProfilePayload) => {
      // Ignore heartbeat-only updates (e.g., last_active_at / is_online)
      if (payload.eventType === 'UPDATE' && payload.new) {
        const rowId = typeof payload.new.id === 'string' ? payload.new.id : null;
        const existing = rowId
          ? profilesRef.current.find((p) => p.id === rowId)
          : undefined;
        if (existing) {
          const changed = PROFILE_CONTACT_FIELDS.some((field) => {
            const incoming = payload.new?.[field] ?? null;
            const current = (existing as unknown as Record<string, unknown>)[field] ?? null;
            return incoming !== current;
          });
          if (!changed) return;
        }
      }

      if (profilesTimer) clearTimeout(profilesTimer);
      profilesTimer = setTimeout(() => {
        if (active) void fetchProfilesOnly();
      }, 500);
    };

    const channel = supabase
      .channel(`contact-directory-sync-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lgu_contacts' },
        scheduleLguSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'affiliated_contacts' },
        scheduleAffiliatedSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload: RealtimeProfilePayload) => scheduleProfilesSync(payload)
      )
      .subscribe();

    return () => {
      active = false;
      if (lguTimer) clearTimeout(lguTimer);
      if (affiliatedTimer) clearTimeout(affiliatedTimer);
      if (profilesTimer) clearTimeout(profilesTimer);
      supabase.removeChannel(channel);
    };
  }, [
    fetchAllDirectoryData,
    fetchLguContactsOnly,
    fetchAffiliatedContactsOnly,
    fetchProfilesOnly,
  ]);

  // Stable UI callbacks so React.memo on ContactTable & rows stays intact
  const handleTabChange = useCallback((nextTab: DirectoryTab) => {
    activeTabRef.current = nextTab;
    setActiveTab(nextTab);
    patchCachedContactDirectoryData({ activeTab: nextTab });
  }, []);

  const handleViewContact = useCallback((item: SelectedContactView) => {
    setHasOpenedDrawer(true);
    setSelectedContact(item);
  }, []);

  const handleEditContact = useCallback(
    (item: Extract<SelectedContactView, { category: 'lgu' | 'affiliated' }>) => {
      setHasOpenedForm(true);
      setEditingTarget(
        item.category === 'lgu'
          ? { category: 'lgu', data: item.data }
          : { category: 'affiliated', data: item.data }
      );
    },
    []
  );

  const handleDeleteContact = useCallback(
    (item: Extract<SelectedContactView, { category: 'lgu' | 'affiliated' }>) => {
      setHasOpenedDelete(true);
      setDeletingTarget(
        item.category === 'lgu'
          ? { category: 'lgu', data: item.data }
          : { category: 'affiliated', data: item.data }
      );
    },
    []
  );

  const handleDrawerEdit = useCallback(
    (item: SelectedContactView) => {
      if (item.category === 'profiles') return;
      handleEditContact(item);
    },
    [handleEditContact]
  );

  const handleDrawerDelete = useCallback(
    (item: SelectedContactView) => {
      if (item.category === 'profiles') return;
      handleDeleteContact(item);
    },
    [handleDeleteContact]
  );

  const handleCloseDrawer = useCallback(() => setSelectedContact(null), []);
  const handleCloseForm = useCallback(() => setEditingTarget(null), []);
  const handleCloseDelete = useCallback(() => setDeletingTarget(null), []);

  // Add / Edit submit handler with write-through SWR cache update
  const handleSaveContact = useCallback(
    async (values: ContactFormValues) => {
      if (!editingTarget || !canManage) return;
      setIsSubmitting(true);

      const actorId = user?.id ?? null;
      const actorName = profile?.full_name?.trim() || user?.email || 'Officer';
      const isLgu = editingTarget.category === 'lgu';
      const tableName = isLgu ? 'lgu_contacts' : 'affiliated_contacts';
      const orgColumn = isLgu ? 'municipality_city' : 'company_division';
      const selectCols = isLgu ? LGU_CONTACT_SELECT : AFFILIATED_CONTACT_SELECT;

      try {
        if (editingTarget.data) {
          const payload: Record<string, unknown> = {
            [orgColumn]: values.organization,
            contact_person: values.contact_person,
            contact_number: values.contact_number,
            secondary_contact_number: values.secondary_contact_number || null,
            email: values.email || null,
            updated_by: actorId,
            updated_by_name: actorName,
            updated_at: new Date().toISOString(),
          };

          const { data, error } = await supabase
            .from(tableName)
            .update(payload)
            .eq('id', editingTarget.data.id)
            .select(selectCols)
            .single();

          if (error) throw new Error(error.message);

          if (isLgu && data) {
            const updated = data as unknown as LguContactItem;
            const nextLgu = lguRef.current
              .map((item) => (item.id === updated.id ? updated : item))
              .sort((a, b) =>
                a.municipality_city.localeCompare(b.municipality_city)
              );
            commitDirectoryState(
              profilesRef.current,
              nextLgu,
              affiliatedRef.current,
              areaSuggestionsRef.current
            );
            setSelectedContact((prev) =>
              prev?.category === 'lgu' && prev.data.id === updated.id
                ? { category: 'lgu', data: updated }
                : prev
            );
          } else if (!isLgu && data) {
            const updated = data as unknown as AffiliatedContactItem;
            const nextAffiliated = affiliatedRef.current
              .map((item) => (item.id === updated.id ? updated : item))
              .sort((a, b) =>
                a.company_division.localeCompare(b.company_division)
              );
            commitDirectoryState(
              profilesRef.current,
              lguRef.current,
              nextAffiliated,
              areaSuggestionsRef.current
            );
            setSelectedContact((prev) =>
              prev?.category === 'affiliated' && prev.data.id === updated.id
                ? { category: 'affiliated', data: updated }
                : prev
            );
          }

          setEditingTarget(null);
          showToast(
            'Contact Updated',
            `${values.contact_person} (${values.organization}) has been updated.`
          );
        } else {
          const payload: Record<string, unknown> = {
            [orgColumn]: values.organization,
            contact_person: values.contact_person,
            contact_number: values.contact_number,
            secondary_contact_number: values.secondary_contact_number || null,
            email: values.email || null,
            created_by: actorId,
            created_by_name: actorName,
            updated_by: actorId,
            updated_by_name: actorName,
          };

          const { data, error } = await supabase
            .from(tableName)
            .insert(payload)
            .select(selectCols)
            .single();

          if (error) throw new Error(error.message);

          if (isLgu && data) {
            const created = data as unknown as LguContactItem;
            const nextLgu = [...lguRef.current, created].sort((a, b) =>
              a.municipality_city.localeCompare(b.municipality_city)
            );
            commitDirectoryState(
              profilesRef.current,
              nextLgu,
              affiliatedRef.current,
              areaSuggestionsRef.current
            );
          } else if (!isLgu && data) {
            const created = data as unknown as AffiliatedContactItem;
            const nextAffiliated = [...affiliatedRef.current, created].sort(
              (a, b) => a.company_division.localeCompare(b.company_division)
            );
            commitDirectoryState(
              profilesRef.current,
              lguRef.current,
              nextAffiliated,
              areaSuggestionsRef.current
            );
          }

          setEditingTarget(null);
          showToast(
            'Contact Added',
            `${values.contact_person} (${values.organization}) has been added to the directory.`
          );
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to save contact.';
        showToast('Save Failed', msg, 'error');
      } finally {
        setIsSubmitting(false);
      }
    },
    [editingTarget, canManage, user, profile, commitDirectoryState, showToast]
  );

  // Delete handler with write-through SWR cache update
  const handleConfirmDelete = useCallback(async () => {
    if (!deletingTarget || !canManage) return;
    setIsDeleting(true);

    const isLgu = deletingTarget.category === 'lgu';
    const tableName = isLgu ? 'lgu_contacts' : 'affiliated_contacts';
    const targetId = deletingTarget.data.id;
    const personName = deletingTarget.data.contact_person;

    try {
      const { error } = await supabase.from(tableName).delete().eq('id', targetId);
      if (error) throw new Error(error.message);

      if (isLgu) {
        const nextLgu = lguRef.current.filter((item) => item.id !== targetId);
        commitDirectoryState(
          profilesRef.current,
          nextLgu,
          affiliatedRef.current,
          areaSuggestionsRef.current
        );
      } else {
        const nextAffiliated = affiliatedRef.current.filter(
          (item) => item.id !== targetId
        );
        commitDirectoryState(
          profilesRef.current,
          lguRef.current,
          nextAffiliated,
          areaSuggestionsRef.current
        );
      }

      setSelectedContact((prev) => (prev?.data.id === targetId ? null : prev));
      setDeletingTarget(null);
      showToast('Contact Removed', `${personName} has been removed from the directory.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to remove contact.';
      showToast('Remove Failed', msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  }, [deletingTarget, canManage, commitDirectoryState, showToast]);

  const tabs = useMemo(
    () => [
      {
        id: 'profiles' as DirectoryTab,
        label: 'Profile Directory',
        icon: Users,
      },
      {
        id: 'lgu' as DirectoryTab,
        label: 'LGU Contacts',
        icon: MapPin,
      },
      {
        id: 'affiliated' as DirectoryTab,
        label: 'Affiliated Contacts',
        icon: Building2,
      },
    ],
    []
  );

  return (
    <AppLayoutShell
      title="Contact Directory"
      subtitle="Personnel, LGU DRRM & Affiliated Agency Contacts"
      screen="Contact Directory"
    >
      <div className="max-w-7xl mx-auto space-y-6 pb-12">
        {/* 1. HEADER SECTION */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center shrink-0">
                <BookUser className="w-5 h-5" />
              </div>
              <h1
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isDark ? 'text-white' : 'text-[#1E293B]'
                }`}
              >
                Contact Directory
              </h1>
            </div>
            <p
              className={`text-sm mt-1 ${
                isDark ? 'text-slate-400' : 'text-[#505F76]'
              }`}
            >
              Centralized contact records for system personnel, LGU DRRM focal persons, and affiliated partner divisions.
            </p>
          </div>

          {canManage && activeTab !== 'profiles' && (
            <PrimaryButton
              type="button"
              pill
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setHasOpenedForm(true);
                setEditingTarget({
                  category: activeTab === 'lgu' ? 'lgu' : 'affiliated',
                  data: null,
                });
              }}
            >
              {activeTab === 'lgu' ? 'Add LGU Contact' : 'Add Affiliated Contact'}
            </PrimaryButton>
          )}
        </div>

        {/* View-Only Notice when RBAC is View Only */}
        {viewOnly && <ViewOnlyNotice screen="Contact Directory" />}

        {/* 2. CATEGORY SEGMENTED TOGGLE */}
        <div>
          <div
            role="tablist"
            aria-label="Contact Directory Categories"
            className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full border ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B]'
                : 'bg-[#F1F5F9] border-[#E2E8F0]/80'
            }`}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'bg-[#004AC6] text-white shadow-xs'
                        : 'bg-white text-[#004AC6] shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-[#505F76] hover:text-[#1E293B]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. MEMOIZED TABLE VIEW (zero remount on tab switch) */}
        <ContactTable
          activeTab={activeTab}
          profiles={profiles}
          lguContacts={lguContacts}
          affiliatedContacts={affiliatedContacts}
          isLoading={isLoading}
          canManage={canManage}
          onView={handleViewContact}
          onEdit={handleEditContact}
          onDelete={handleDeleteContact}
        />
      </div>

      {/* 4. LAZY VIEW SIDE MODAL (Contact Information + Creation Information Cards) */}
      {(hasOpenedDrawer || selectedContact) && (
        <ContactViewDrawer
          selected={selectedContact}
          canManage={canManage}
          onClose={handleCloseDrawer}
          onEdit={handleDrawerEdit}
          onDelete={handleDrawerDelete}
        />
      )}

      {/* 5. LAZY ADD / EDIT CONTACT MODAL */}
      {(hasOpenedForm || editingTarget) && (
        <ContactFormModal
          target={editingTarget}
          areaSuggestions={areaSuggestions}
          isSubmitting={isSubmitting}
          onClose={handleCloseForm}
          onSubmit={handleSaveContact}
        />
      )}

      {/* 6. LAZY DELETE CONFIRMATION MODAL */}
      {(hasOpenedDelete || deletingTarget) && (
        <ContactDeleteModal
          target={deletingTarget}
          isDeleting={isDeleting}
          onClose={handleCloseDelete}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* 7. TOAST NOTIFICATION */}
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
