'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Briefcase,
  Check,
  GitFork,
  Mail,
  PenLine,
  Phone,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeInitials,
  createIcsId,
  type IcsAddTarget,
  type IcsExistingUserOption,
  type IcsPersonCard,
} from '@/app/eoc-management/_components/ics-types';

export interface AddIcsNodeModalProps {
  target: IcsAddTarget | null;
  isDark: boolean;
  existingUsers: readonly IcsExistingUserOption[];
  onClose: () => void;
  onSubmit: (
    target: IcsAddTarget,
    newCard: IcsPersonCard,
    subUnitLabel?: string
  ) => void;
}

export function AddIcsNodeModal({
  target,
  isDark,
  existingUsers,
  onClose,
  onSubmit,
}: AddIcsNodeModalProps) {
  return (
    <AnimatePresence>
      {target && (
        <AddIcsNodeModalContent
          target={target}
          isDark={isDark}
          existingUsers={existingUsers}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function AddIcsNodeModalContent({
  target,
  isDark,
  existingUsers,
  onClose,
  onSubmit,
}: Omit<AddIcsNodeModalProps, 'target'> & { target: IcsAddTarget }) {
  const [nameInput, setNameInput] = useState('');
  const [selectedUser, setSelectedUser] =
    useState<IcsExistingUserOption | null>(null);
  const [roleTitle, setRoleTitle] = useState(target.defaultRoleHint || '');
  const [subtitle, setSubtitle] = useState('');
  const [primaryMobile, setPrimaryMobile] = useState('');
  const [secondaryMobile, setSecondaryMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subUnitLabel, setSubUnitLabel] = useState('SAR Team 4');
  const [hasTyped, setHasTyped] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>();
  const [mobileError, setMobileError] = useState<string | undefined>();

  const nameWrapperRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [dropdownCoords, setDropdownCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  } | null>(null);

  const isAddingSubColumn = target.kind === 'eoc-cluster-subcolumns';

  // Debounce contact search input and open suggestions only after the user types
  useEffect(() => {
    if (!hasTyped) return;
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setIsSuggestionsOpen(true);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [nameInput, hasTyped]);

  const filteredUsers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return existingUsers
      .filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          (u.positionTitle && u.positionTitle.toLowerCase().includes(q)) ||
          (u.division && u.division.toLowerCase().includes(q)) ||
          (u.organization && u.organization.toLowerCase().includes(q)) ||
          (u.primaryMobile && u.primaryMobile.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.sourceLabel && u.sourceLabel.toLowerCase().includes(q))
      )
      .slice(0, 10);
  }, [existingUsers, debouncedQuery]);

  const exactExistingMatch = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return null;
    return existingUsers.find((u) => u.fullName.toLowerCase() === q) ?? null;
  }, [existingUsers, debouncedQuery]);

  const showSuggestions =
    isSuggestionsOpen && hasTyped && debouncedQuery.trim().length > 0;

  // Position portaled user suggestions menu
  useEffect(() => {
    if (!showSuggestions || !nameWrapperRef.current) return;

    const updatePosition = () => {
      if (!nameWrapperRef.current) return;
      const rect = nameWrapperRef.current.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const viewportW = window.innerWidth;
      const spaceBelow = viewportH - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(
        150,
        Math.min(260, openUp ? spaceAbove : spaceBelow)
      );
      const width = Math.min(rect.width, viewportW - 24);
      const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;
      setDropdownCoords({ top, left, width, maxHeight, openUp });
    };

    updatePosition();

    const handleMouseDown = (e: MouseEvent) => {
      const node = e.target as Node;
      if (
        nameWrapperRef.current?.contains(node) ||
        dropdownRef.current?.contains(node)
      ) {
        return;
      }
      setIsSuggestionsOpen(false);
    };

    const handleScrollOrResize = (e: Event) => {
      if (
        dropdownRef.current &&
        e.target instanceof Node &&
        dropdownRef.current.contains(e.target)
      ) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [showSuggestions]);

  // Close suggestions first on Escape, otherwise close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showSuggestions) {
        setIsSuggestionsOpen(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSuggestions, onClose]);

  const handleSelectExistingUser = (user: IcsExistingUserOption) => {
    setSelectedUser(user);
    setNameInput(user.fullName);
    if (!roleTitle.trim() && user.positionTitle) {
      setRoleTitle(user.positionTitle);
    }
    if (!subtitle.trim() && user.organization && user.source !== 'profile') {
      setSubtitle(user.organization);
    }
    setPrimaryMobile(user.primaryMobile ?? '');
    setSecondaryMobile(user.secondaryMobile ?? '');
    setEmail(user.email ?? '');
    setNameError(undefined);
    setMobileError(undefined);
    setHasTyped(false);
    setDebouncedQuery('');
    setIsSuggestionsOpen(false);
  };

  const handleChooseManual = () => {
    setSelectedUser(null);
    setNameError(undefined);
    setHasTyped(false);
    setDebouncedQuery('');
    setIsSuggestionsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    const trimmedPrimaryMobile = primaryMobile.trim();
    const trimmedSecondaryMobile = secondaryMobile.trim();
    const trimmedEmail = email.trim();

    let hasError = false;
    if (!trimmedName) {
      setNameError('Please enter or select a personnel name.');
      hasError = true;
    }
    if (!trimmedPrimaryMobile) {
      setMobileError('Primary mobile number is required.');
      hasError = true;
    }
    if (hasError) return;

    const matchedUser =
      selectedUser &&
      selectedUser.fullName.toLowerCase() === trimmedName.toLowerCase()
        ? selectedUser
        : null;

    const cleanRole = roleTitle.trim();
    const cleanSub = subtitle.trim();

    const newCard: IcsPersonCard = {
      id: createIcsId('node'),
      name: trimmedName,
      roleTitle: cleanRole || undefined,
      subtitle: cleanSub || undefined,
      initials: computeInitials(trimmedName),
      tier: target.defaultTier,
      userId:
        matchedUser && (!matchedUser.source || matchedUser.source === 'profile')
          ? matchedUser.id
          : null,
      primaryMobile: trimmedPrimaryMobile,
      secondaryMobile: trimmedSecondaryMobile || null,
      email: trimmedEmail || null,
      division: matchedUser?.division ?? null,
      avatarUrl: matchedUser?.avatarUrl ?? null,
      isManual: !matchedUser,
    };

    onSubmit(
      target,
      newCard,
      isAddingSubColumn ? subUnitLabel.trim() || 'SAR Team' : undefined
    );
    onClose();
  };

  const inputBaseClass = isDark
    ? 'w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#004AC6] focus:ring-2 focus:ring-[#004AC6]/25 transition-all'
    : 'w-full rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#191b23] placeholder:text-[#434654]/60 focus:bg-white focus:outline-none focus:border-[#004ac6] focus:ring-2 focus:ring-[#dbe1ff] transition-all';

  const labelClass = `text-xs font-semibold ${
    isDark ? 'text-slate-300' : 'text-[#434654]'
  }`;

  return (
    <div
      className="fixed inset-0 z-[9988] flex items-center justify-center p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="addIcsNodeTitle"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#191b23]/35 backdrop-blur-sm"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className={`relative z-10 w-full max-w-lg max-h-[90vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
            : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
        }`}
      >
        {/* Header */}
        <div
          className={`px-6 py-5 border-b flex items-center justify-between gap-4 shrink-0 ${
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
                  : 'bg-[#dbe1ff] text-[#004ac6]'
              }`}
            >
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="addIcsNodeTitle"
                className="text-lg font-semibold tracking-tight truncate"
              >
                {target.kind === 'assign-slot'
                  ? 'Assign ICS Position'
                  : 'Add ICS Component'}
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <GitFork
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isDark ? 'text-sky-400' : 'text-[#004ac6]'
                  }`}
                />
                <span
                  className={`text-xs font-medium truncate ${
                    isDark ? 'text-sky-300' : 'text-[#003594]'
                  }`}
                >
                  {target.branchPath}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#0B1220] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="add-ics-node-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-4"
          noValidate
        >
          <div
            className={`rounded-2xl border p-5 shadow-2xs flex flex-col gap-4 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            {isAddingSubColumn && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ics-subunit-label" className={labelClass}>
                  Team / Unit Branch Label <span className="text-rose-500">*</span>
                </label>
                <input
                  id="ics-subunit-label"
                  type="text"
                  value={subUnitLabel}
                  onChange={(e) => setSubUnitLabel(e.target.value)}
                  placeholder="e.g. SAR Team 4"
                  className={inputBaseClass}
                />
              </div>
            )}

            {/* Personnel Name (Autocomplete Suggestions + Manual Entry) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ics-person-name" className={labelClass}>
                  Personnel Name <span className="text-rose-500">*</span>
                </label>
                {selectedUser ? (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      selectedUser.source === 'lgu'
                        ? isDark
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                        : selectedUser.source === 'affiliated'
                        ? isDark
                          ? 'bg-violet-500/20 text-violet-300'
                          : 'bg-violet-50 text-violet-700 border border-violet-200'
                        : isDark
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    <UserCheck className="w-3 h-3" />
                    {selectedUser.sourceLabel || 'Directory'} Linked
                  </span>
                ) : nameInput.trim() ? (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isDark
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-[#e7eeff] text-[#003594]'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Manual Entry
                  </span>
                ) : null}
              </div>

              <div ref={nameWrapperRef} className="relative">
                <Search
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                />
                <input
                  id="ics-person-name"
                  type="text"
                  autoComplete="off"
                  autoFocus
                  value={nameInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setNameInput(nextVal);
                    if (
                      selectedUser &&
                      selectedUser.fullName.toLowerCase() !==
                        nextVal.trim().toLowerCase()
                    ) {
                      setSelectedUser(null);
                    }
                    if (nameError) setNameError(undefined);
                    if (!nextVal.trim()) {
                      setHasTyped(false);
                      setDebouncedQuery('');
                      setIsSuggestionsOpen(false);
                    } else {
                      setHasTyped(true);
                    }
                  }}
                  placeholder="Type name to search Contact Directory or add manually..."
                  className={`${inputBaseClass} pl-10 pr-9 ${
                    nameError ? 'border-rose-500' : ''
                  }`}
                />
                {nameInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput('');
                      setSelectedUser(null);
                      setHasTyped(false);
                      setDebouncedQuery('');
                      setIsSuggestionsOpen(false);
                    }}
                    aria-label="Clear name"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {nameError ? (
                <p className="text-xs text-rose-500 font-medium">{nameError}</p>
              ) : (
                <p
                  className={`text-[11px] ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  Start typing to see matching Profile, LGU, or Affiliated contacts from Contact Directory, or enter a name manually.
                </p>
              )}
            </div>

            {/* Role / Position Title */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ics-role-title" className={labelClass}>
                Role / Position Title{' '}
                <span
                  className={`font-normal ${
                    isDark ? 'text-slate-500' : 'text-[#737685]'
                  }`}
                >
                  (Optional for team members)
                </span>
              </label>
              <div className="relative">
                <Briefcase
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                />
                <input
                  id="ics-role-title"
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder={
                    target.defaultRoleHint || 'e.g. Operations Officer, PEO REP'
                  }
                  className={`${inputBaseClass} pl-10`}
                />
              </div>
            </div>

            {/* Optional Subtitle */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ics-subtitle" className={labelClass}>
                Unit / Agency Note{' '}
                <span
                  className={`font-normal ${
                    isDark ? 'text-slate-500' : 'text-[#737685]'
                  }`}
                >
                  (Optional)
                </span>
              </label>
              <input
                id="ics-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. (Fund Donors), Provincial Office"
                className={inputBaseClass}
              />
            </div>

            {/* Contact Details Section */}
            <div
              className={`pt-3 mt-1 border-t flex flex-col gap-3.5 ${
                isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
              }`}
            >
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-sky-400' : 'text-[#003594]'
                }`}
              >
                Contact Details
              </span>

              {/* Primary Mobile Number (Required) */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ics-primary-mobile" className={labelClass}>
                  Primary Mobile Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <input
                    id="ics-primary-mobile"
                    type="tel"
                    value={primaryMobile}
                    onChange={(e) => {
                      setPrimaryMobile(e.target.value);
                      if (mobileError) setMobileError(undefined);
                    }}
                    placeholder="+63 9XX XXX XXXX"
                    className={`${inputBaseClass} pl-10 ${
                      mobileError ? 'border-rose-500' : ''
                    }`}
                  />
                </div>
                {mobileError && (
                  <p className="text-xs text-rose-500 font-medium">
                    {mobileError}
                  </p>
                )}
              </div>

              {/* Secondary Mobile Number (Optional) */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ics-secondary-mobile" className={labelClass}>
                  Secondary Mobile Number{' '}
                  <span
                    className={`font-normal ${
                      isDark ? 'text-slate-500' : 'text-[#737685]'
                    }`}
                  >
                    (Optional)
                  </span>
                </label>
                <div className="relative">
                  <Phone
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <input
                    id="ics-secondary-mobile"
                    type="tel"
                    value={secondaryMobile}
                    onChange={(e) => setSecondaryMobile(e.target.value)}
                    placeholder="+63 9XX XXX XXXX"
                    className={`${inputBaseClass} pl-10`}
                  />
                </div>
              </div>

              {/* Email Address (Optional) */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ics-email" className={labelClass}>
                  Email Address{' '}
                  <span
                    className={`font-normal ${
                      isDark ? 'text-slate-500' : 'text-[#737685]'
                    }`}
                  >
                    (Optional)
                  </span>
                </label>
                <div className="relative">
                  <Mail
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <input
                    id="ics-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@pdrrmo.cebu.gov.ph"
                    className={`${inputBaseClass} pl-10`}
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div
          className={`px-6 py-4 border-t flex items-center justify-end gap-3 shrink-0 ${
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
            type="submit"
            form="add-ics-node-form"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {target.kind === 'assign-slot' ? 'Assign Officer' : 'Add to ICS'}
            </span>
          </button>
        </div>
      </motion.div>

      {/* Portaled Contact Directory Suggestions + Manual Entry Choice Cards */}
      {showSuggestions &&
        dropdownCoords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            style={{
              position: 'fixed',
              left: dropdownCoords.left,
              width: dropdownCoords.width,
              top: dropdownCoords.openUp ? undefined : dropdownCoords.top,
              bottom: dropdownCoords.openUp
                ? window.innerHeight - dropdownCoords.top
                : undefined,
              maxHeight: dropdownCoords.maxHeight,
            }}
            className={`z-[9996] rounded-2xl border shadow-2xl overflow-y-auto p-2 flex flex-col gap-1.5 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            {filteredUsers.length > 0 && (
              <div
                className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              >
                Suggested Contacts (Contact Directory)
              </div>
            )}

            {filteredUsers.map((user) => {
              const isSelected = selectedUser?.id === user.id;
              const badgeClasses =
                user.source === 'lgu'
                  ? isDark
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-sky-50 text-sky-700'
                  : user.source === 'affiliated'
                  ? isDark
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'bg-violet-50 text-violet-700'
                  : isDark
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-emerald-50 text-emerald-700';

              const badgeText =
                user.sourceLabel ||
                (user.source === 'lgu'
                  ? 'LGU Contact'
                  : user.source === 'affiliated'
                  ? 'Affiliated Contact'
                  : 'Profile Directory');

              return (
                <button
                  key={user.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectExistingUser(user)}
                  className={`w-full rounded-xl border p-2.5 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-[#004AC6]/20 border-[#004AC6]/60'
                        : 'bg-[#f3f6ff] border-[#004ac6]/40'
                      : isDark
                      ? 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#f8fafc]/70 border-[#e2e8f0]/80 hover:bg-[#f3f3fd]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 overflow-hidden ${
                        user.source === 'lgu'
                          ? isDark
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-sky-100 text-sky-700'
                          : user.source === 'affiliated'
                          ? isDark
                            ? 'bg-violet-500/20 text-violet-300'
                            : 'bg-violet-100 text-violet-700'
                          : isDark
                          ? 'bg-[#004AC6]/30 text-sky-300'
                          : 'bg-[#dbe1ff] text-[#003594]'
                      }`}
                    >
                      {user.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{computeInitials(user.fullName)}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold truncate">
                          {user.fullName}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeClasses}`}
                        >
                          {badgeText}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        {user.positionTitle || 'Operations Personnel'}
                        {user.division && user.division !== user.positionTitle
                          ? ` · ${user.division}`
                          : ''}
                        {user.primaryMobile ? ` · ${user.primaryMobile}` : ''}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#004ac6] text-white'
                        : isDark
                        ? 'border border-slate-700'
                        : 'border border-[#cbd5e1]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}

            {/* Manual Entry Option Card */}
            {debouncedQuery.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!selectedUser && !exactExistingMatch}
                onClick={handleChooseManual}
                className={`w-full rounded-xl border p-2.5 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  !selectedUser
                    ? isDark
                      ? 'bg-slate-800/90 border-sky-500/40'
                      : 'bg-[#f3f6ff] border-[#004ac6]/35'
                    : isDark
                    ? 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                    : 'bg-[#f8fafc] border-[#e2e8f0] hover:bg-[#f3f3fd]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDark
                        ? 'bg-slate-800 text-sky-300'
                        : 'bg-[#e7eeff] text-[#003594]'
                    }`}
                  >
                    <PenLine className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold truncate">
                        Use manual name: &ldquo;{debouncedQuery.trim()}&rdquo;
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isDark
                            ? 'bg-slate-700 text-slate-200'
                            : 'bg-[#e2e2ec] text-[#191b23]'
                        }`}
                      >
                        Manual
                      </span>
                    </div>
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      Save as custom / partner agency personnel entry
                    </p>
                  </div>
                </div>

                {!selectedUser && (
                  <div className="w-5 h-5 rounded-full bg-[#004ac6] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
