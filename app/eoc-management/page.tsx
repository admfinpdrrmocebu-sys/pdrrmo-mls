'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ChevronRight,
  ClipboardCheck,
  Eye,
  GitFork,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppLayoutShell } from '@/components/nav-route';
import { ViewOnlyNotice } from '@/components/auth';
import { EocProgressBanner } from '@/components/eoc/eoc-progress-banner';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { useEoc } from '@/lib/eoc/eoc-context';
import { useEocIcsStore } from '@/lib/eoc/eoc-ics-store';
import {
  AddDisasterModal,
  EditDisasterModal,
  type DisasterUpdatePayload,
} from './_components/add-disaster-modal';
import { DeleteDisasterModal } from './_components/delete-disaster-modal';
import {
  generateNextCodePrefix,
  generateNextDisasterId,
  getAlertBadgeClasses,
  getStatusBadgeClasses,
  type EocRecord,
} from './_components/types';

export default function EocManagementPage() {
  const { canWrite, isViewOnly, profile, user } = useAuth();
  const { isDark } = useTheme();
  const { activeEoc } = useEoc();
  const canManage = canWrite('EOC Management');
  const viewOnly = isViewOnly('EOC Management');

  // Dynamic Supabase EOC & ICS Store
  const {
    records,
    isLoading,
    hasLoaded,
    error: storeError,
    addDisaster,
    updateDisaster,
    deleteDisaster,
  } = useEocIcsStore();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EocRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<EocRecord | null>(null);

  // Search (250ms debounced)
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Portaled 3-dots menu & View Side Modal state
  const [openMenu, setOpenMenu] = useState<{
    record: EocRecord;
    top: number;
    left: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<EocRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close 3-dots menu on outside click, Escape, scroll, or resize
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

  // Close View Side Modal on Escape
  useEffect(() => {
    if (!selectedRecord) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedRecord(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedRecord]);

  const filteredRecords = useMemo(() => {
    if (!debouncedQuery) return records;
    return records.filter(
      (r) =>
        r.codeName.toLowerCase().includes(debouncedQuery) ||
        r.type.toLowerCase().includes(debouncedQuery) ||
        r.status.toLowerCase().includes(debouncedQuery) ||
        r.alertCode.toLowerCase().includes(debouncedQuery) ||
        r.disasterCode.toLowerCase().includes(debouncedQuery) ||
        r.id.toLowerCase().includes(debouncedQuery)
    );
  }, [records, debouncedQuery]);

  const nextDisasterId = useMemo(() => generateNextDisasterId(records), [records]);
  const suggestedCodePrefix = useMemo(
    () => generateNextCodePrefix(records),
    [records]
  );

  const handleAddDisaster = async (newRecord: EocRecord) => {
    setActionError(null);
    const res = await addDisaster({
      disasterCode: newRecord.disasterCode || nextDisasterId,
      eocActivationId: activeEoc?.id ?? null,
      codeName: newRecord.codeName,
      type: newRecord.type,
      status: newRecord.status,
      alertCode: newRecord.alertCode,
      activatedById: user?.id ?? null,
      activatedByName:
        profile?.full_name?.trim() ||
        user?.email?.split('@')[0] ||
        newRecord.activatedBy ||
        'Operations Officer',
    });
    if (!res.ok && res.error) {
      setActionError(res.error);
    }
  };

  const handleEditDisaster = async (
    disasterId: string,
    updates: DisasterUpdatePayload
  ) => {
    setActionError(null);
    const res = await updateDisaster(disasterId, updates, {
      userId: user?.id ?? null,
      userName: profile?.full_name ?? user?.email ?? null,
    });
    if (!res.ok && res.error) {
      setActionError(res.error);
      return;
    }
    if (res.data) {
      const updated = res.data;
      setSelectedRecord((prev) =>
        prev && prev.id === disasterId ? updated : prev
      );
    }
  };

  const handleConfirmDelete = async (disasterId: string) => {
    setActionError(null);
    const res = await deleteDisaster(disasterId);
    if (!res.ok && res.error) {
      setActionError(res.error);
      return;
    }
    if (selectedRecord?.id === disasterId) {
      setSelectedRecord(null);
    }
  };

  const handleOpenRowMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    record: EocRecord
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();

    setOpenMenu((prev) => {
      if (prev?.record.id === record.id) return null;
      const menuWidth = 152;
      const menuHeight = canManage ? 132 : 52;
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

  return (
    <AppLayoutShell
      title="EOC Management"
      subtitle="Emergency Operation Command"
      screen="EOC Management"
    >
      <div className="w-full max-w-7xl mx-auto space-y-6 pb-12">
        {/* 1. PAGE HEADER */}
        <div className="flex flex-col gap-1">
          <h1
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-[#191b23]'
            }`}
          >
            Emergency Operation Center (EOC)
          </h1>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-[#434654]'}`}>
            Coordinate provincial disaster activations, alert statuses, and ICS command structures across Cebu.
          </p>
        </div>

        {viewOnly && (
          <ViewOnlyNotice
            screen="EOC Management"
            message="You are viewing EOC Management in read-only mode."
          />
        )}

        {/* 2. EMERGENCY OPERATION COMMAND (EOC) STATUS BAR */}
        <section aria-label="Emergency Operation Command Status">
          <EocProgressBanner isOnEocManagement />
        </section>

        {(storeError || actionError) && (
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
              <span className="truncate">{actionError || storeError}</span>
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

        {/* 3. EOC OPERATIONS TABLE CARD */}
        <section
          aria-label="EOC Operations Table"
          className={`rounded-2xl border shadow-xs overflow-hidden ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#e2e8f0]'
          }`}
        >
          {/* Toolbar */}
          <div
            className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b ${
              isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
            }`}
          >
            {/* Debounced Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search
                className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search EOC code name, type, or alert code..."
                aria-label="Search EOC records"
                className={`w-full pl-11 pr-9 py-2.5 rounded-full border text-sm transition-all focus:outline-none focus:ring-2 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6] focus:ring-[#004AC6]/25'
                    : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23] placeholder:text-[#434654] focus:bg-white focus:border-[#004ac6] focus:ring-[#dbe1ff]'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDebouncedQuery('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Right Toolbar Buttons */}
            <div className="flex items-center gap-3 flex-wrap">
              <Link
                href="/eoc-management/ics"
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-200 active:scale-95 cursor-pointer ${
                  isDark
                    ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                    : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                <GitFork className="w-4 h-4" />
                <span>ICS Structure</span>
              </Link>

              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setSelectedRecord(null);
                    setIsAddModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Disaster</span>
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-xs font-semibold ${
                    isDark
                      ? 'border-[#1E293B] bg-slate-900/40 text-slate-400'
                      : 'border-[#e2e8f0] bg-[#f8fafc]/60 text-[#434654]'
                  }`}
                >
                  <th className="py-3.5 px-6">Code Name</th>
                  <th className="py-3.5 px-6">Type</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Alert Code</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>

              <tbody
                className={`divide-y text-sm ${
                  isDark ? 'divide-[#1E293B]' : 'divide-[#e2e8f0]'
                }`}
              >
                {isLoading && !hasLoaded ? (
                  <tr>
                    <td
                      colSpan={5}
                      className={`py-12 px-6 text-center text-sm ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      <div className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#004ac6]" />
                        <span>Loading EOC disaster records...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className={`py-12 px-6 text-center text-sm ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      {records.length === 0
                        ? 'No disaster records yet. Click "Add Disaster" to register a provincial EOC operation.'
                        : 'No EOC records matched your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRecord(row)}
                      className={`transition-colors cursor-pointer ${
                        isDark
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-[#f3f3fd]/70'
                      }`}
                    >
                      <td
                        className={`py-4 px-6 font-semibold whitespace-nowrap ${
                          isDark ? 'text-slate-100' : 'text-[#191b23]'
                        }`}
                      >
                        {row.codeName}
                      </td>
                      <td
                        className={`py-4 px-6 whitespace-nowrap ${
                          isDark ? 'text-slate-300' : 'text-[#434654]'
                        }`}
                      >
                        {row.type}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClasses(
                            row.status,
                            isDark
                          )}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              row.status === 'Ongoing'
                                ? 'bg-[#004ac6] dark:bg-sky-400'
                                : 'bg-[#505f76] dark:bg-slate-400'
                            }`}
                          />
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getAlertBadgeClasses(
                            row.alertCode,
                            isDark
                          )}`}
                        >
                          {row.alertCode}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => handleOpenRowMenu(e, row)}
                          aria-label={`Actions for ${row.codeName}`}
                          className={`inline-flex items-center justify-center p-2 rounded-full transition-colors cursor-pointer ${
                            openMenu?.record.id === row.id
                              ? isDark
                                ? 'bg-slate-700 text-white'
                                : 'bg-[#e7e7f2] text-[#191b23]'
                              : isDark
                              ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                              : 'text-[#434654] hover:bg-[#e7e7f2] hover:text-[#191b23]'
                          }`}
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 4. PORTALED 3-DOTS ACTION MENU */}
      {openMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: openMenu.top, left: openMenu.left, width: 152 }}
            className={`fixed z-[9970] rounded-2xl border shadow-lg py-1.5 text-left ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-200'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
            role="menu"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.record;
                setOpenMenu(null);
                setSelectedRecord(target);
              }}
              className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors cursor-pointer ${
                isDark ? 'hover:bg-slate-800' : 'hover:bg-[#f3f3fd]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View</span>
            </button>

            {canManage && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = openMenu.record;
                    setOpenMenu(null);
                    setEditingRecord(target);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-slate-800' : 'hover:bg-[#f3f3fd]'
                  }`}
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = openMenu.record;
                    setOpenMenu(null);
                    setDeletingRecord(target);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors cursor-pointer ${
                    isDark
                      ? 'text-rose-400 hover:bg-rose-500/15'
                      : 'text-[#ba1a1a] hover:bg-[#ffdad6]/40'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>,
          document.body
        )}

      {/* 5. EOC DETAILS VIEW SIDE MODAL (Matches Stitch 3-Card Layout) */}
      <AnimatePresence>
        {selectedRecord && (
          <div
            className="fixed inset-0 z-[9985] flex justify-end print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="eocModalTitle"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSelectedRecord(null)}
              className="fixed inset-0 bg-[#191b23]/25 backdrop-blur-sm"
            />

            {/* Right Slide-Over Side Modal */}
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className={`relative z-10 w-full max-w-md h-full shadow-2xl border-l flex flex-col justify-between overflow-hidden ${
                isDark
                  ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
                  : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
              }`}
            >
              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
                {/* Modal Header */}
                <div className="flex items-center justify-between">
                  <h2
                    id="eocModalTitle"
                    className="text-2xl font-semibold tracking-tight"
                  >
                    EOC Details
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(null)}
                    aria-label="Close modal"
                    className={`p-2 rounded-full border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-[#0F172A] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'bg-white border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
                    }`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Card 1: Disaster Information */}
                <div
                  className={`rounded-2xl border p-5 shadow-2xs flex flex-col gap-4 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B]'
                      : 'bg-white border-[#e2e8f0]'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b pb-3 ${
                      isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
                    }`}
                  >
                    <span className="text-lg font-semibold">
                      Disaster Information
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isDark
                          ? 'bg-[#004AC6]/25 text-sky-300'
                          : 'bg-[#dbe1ff] text-[#003ea8]'
                      }`}
                    >
                      {selectedRecord.disasterCode || selectedRecord.id}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Code Name
                      </span>
                      <span className="text-sm font-semibold">
                        {selectedRecord.codeName}
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Type
                      </span>
                      <span className="text-sm">{selectedRecord.type}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`text-[11px] font-medium ${
                            isDark ? 'text-slate-400' : 'text-[#434654]'
                          }`}
                        >
                          Status
                        </span>
                        <div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClasses(
                              selectedRecord.status,
                              isDark
                            )}`}
                          >
                            {selectedRecord.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span
                          className={`text-[11px] font-medium ${
                            isDark ? 'text-slate-400' : 'text-[#434654]'
                          }`}
                        >
                          Alert Code
                        </span>
                        <div>
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getAlertBadgeClasses(
                              selectedRecord.alertCode,
                              isDark
                            )}`}
                          >
                            {selectedRecord.alertCode}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2: Activation Information */}
                <div
                  className={`rounded-2xl border p-5 shadow-2xs flex flex-col gap-4 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B]'
                      : 'bg-white border-[#e2e8f0]'
                  }`}
                >
                  <div
                    className={`border-b pb-3 ${
                      isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
                    }`}
                  >
                    <span className="text-lg font-semibold">
                      Activation Information
                    </span>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Activated at
                      </span>
                      <span className="text-sm">{selectedRecord.activatedAt}</span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Last Updated at
                      </span>
                      <span className="text-sm">{selectedRecord.updatedAt}</span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        Activated by
                      </span>
                      <span className="text-sm font-semibold">
                        {selectedRecord.activatedBy}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card 3: Disaster Management */}
                <div
                  className={`rounded-2xl border p-5 shadow-2xs flex flex-col gap-4 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B]'
                      : 'bg-white border-[#e2e8f0]'
                  }`}
                >
                  <div
                    className={`border-b pb-3 ${
                      isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
                    }`}
                  >
                    <span className="text-lg font-semibold">
                      Disaster Management
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Link
                      href={`/eoc-management/ics?disasterId=${encodeURIComponent(
                        selectedRecord.id
                      )}`}
                      onClick={() => setSelectedRecord(null)}
                      className={`w-full py-3 flex items-center justify-between text-left rounded-xl px-2 -mx-2 transition-colors group cursor-pointer ${
                        isDark ? 'hover:bg-slate-800/70' : 'hover:bg-[#f3f3fd]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isDark
                              ? 'bg-[#004AC6]/25 text-sky-300'
                              : 'bg-[#dbe1ff] text-[#004ac6]'
                          }`}
                        >
                          <GitFork className="w-5 h-5" />
                        </div>
                        <span
                          className={`text-sm font-semibold transition-colors ${
                            isDark
                              ? 'text-slate-100 group-hover:text-sky-300'
                              : 'text-[#191b23] group-hover:text-[#003594]'
                          }`}
                        >
                          Incident Command System
                        </span>
                      </div>
                      <ChevronRight
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isDark
                            ? 'text-slate-400 group-hover:text-sky-300'
                            : 'text-[#434654] group-hover:text-[#003594]'
                        }`}
                      />
                    </Link>

                    <Link
                      href={`/eoc-management/rdana?disasterId=${encodeURIComponent(
                        selectedRecord.id
                      )}`}
                      onClick={() => setSelectedRecord(null)}
                      className={`w-full py-3 flex items-center justify-between text-left rounded-xl px-2 -mx-2 transition-colors group cursor-pointer ${
                        isDark ? 'hover:bg-slate-800/70' : 'hover:bg-[#f3f3fd]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isDark
                              ? 'bg-[#004AC6]/25 text-sky-300'
                              : 'bg-[#dbe1ff] text-[#004ac6]'
                          }`}
                        >
                          <ClipboardCheck className="w-5 h-5" />
                        </div>
                        <span
                          className={`text-sm font-semibold transition-colors ${
                            isDark
                              ? 'text-slate-100 group-hover:text-sky-300'
                              : 'text-[#191b23] group-hover:text-[#003594]'
                          }`}
                        >
                          Rapid Damage Assessment and Needs Analysis
                        </span>
                      </div>
                      <ChevronRight
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isDark
                            ? 'text-slate-400 group-hover:text-sky-300'
                            : 'text-[#434654] group-hover:text-[#003594]'
                        }`}
                      />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                className={`p-6 border-t flex items-center justify-end gap-3 ${
                  isDark
                    ? 'border-[#1E293B] bg-[#0F172A]'
                    : 'border-[#e2e8f0] bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className={`px-5 py-2.5 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                      : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
                  }`}
                >
                  Close
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      {/* 6. ADD DISASTER MODAL */}
      <AddDisasterModal
        isOpen={isAddModalOpen}
        isDark={isDark}
        nextDisasterId={nextDisasterId}
        suggestedCodePrefix={suggestedCodePrefix}
        defaultActivatedBy={
          profile?.full_name?.trim() ||
          user?.email?.split('@')[0] ||
          'Operations Officer'
        }
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddDisaster}
      />

      {/* 7. EDIT DISASTER MODAL */}
      <EditDisasterModal
        editingRecord={editingRecord}
        isDark={isDark}
        onClose={() => setEditingRecord(null)}
        onSubmit={handleEditDisaster}
      />

      {/* 8. DELETE DISASTER CONFIRMATION MODAL */}
      <DeleteDisasterModal
        record={deletingRecord}
        isDark={isDark}
        onClose={() => setDeletingRecord(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppLayoutShell>
  );
}
