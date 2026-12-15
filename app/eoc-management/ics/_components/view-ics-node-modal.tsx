'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  GitFork,
  Mail,
  Pencil,
  PenLine,
  Phone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  IcsCardContactPatch,
  IcsPersonCard,
} from '@/app/eoc-management/_components/ics-types';

export interface ViewIcsNodeState {
  card: IcsPersonCard;
  branchPath: string;
}

interface ViewIcsNodeModalProps {
  viewState: ViewIcsNodeState | null;
  isEditMode: boolean;
  isDark: boolean;
  onClose: () => void;
  onRemove: (cardId: string) => void;
  onUpdateContact: (cardId: string, patch: IcsCardContactPatch) => void;
}

export function ViewIcsNodeModal({
  viewState,
  isEditMode,
  isDark,
  onClose,
  onRemove,
  onUpdateContact,
}: ViewIcsNodeModalProps) {
  return (
    <AnimatePresence>
      {viewState && (
        <ViewIcsNodeModalContent
          key={viewState.card.id}
          viewState={viewState}
          isEditMode={isEditMode}
          isDark={isDark}
          onClose={onClose}
          onRemove={onRemove}
          onUpdateContact={onUpdateContact}
        />
      )}
    </AnimatePresence>
  );
}

function ViewIcsNodeModalContent({
  viewState,
  isEditMode,
  isDark,
  onClose,
  onRemove,
  onUpdateContact,
}: Omit<ViewIcsNodeModalProps, 'viewState'> & { viewState: ViewIcsNodeState }) {
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [primaryMobile, setPrimaryMobile] = useState(
    viewState.card.primaryMobile ?? ''
  );
  const [secondaryMobile, setSecondaryMobile] = useState(
    viewState.card.secondaryMobile ?? ''
  );
  const [email, setEmail] = useState(viewState.card.email ?? '');
  const [mobileError, setMobileError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isEditingContact) {
          setIsEditingContact(false);
          setMobileError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditingContact, onClose]);

  const handleOpenContactEdit = () => {
    setPrimaryMobile(viewState.card.primaryMobile ?? '');
    setSecondaryMobile(viewState.card.secondaryMobile ?? '');
    setEmail(viewState.card.email ?? '');
    setMobileError(null);
    setIsEditingContact(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrimary = primaryMobile.trim();
    if (!trimmedPrimary) {
      setMobileError('Primary mobile number is required.');
      return;
    }

    onUpdateContact(viewState.card.id, {
      primaryMobile: trimmedPrimary,
      secondaryMobile: secondaryMobile.trim() || null,
      email: email.trim() || null,
    });
    setMobileError(null);
    setIsEditingContact(false);
  };

  const inputClass = isDark
    ? 'w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#004AC6] focus:ring-2 focus:ring-[#004AC6]/25 transition-all'
    : 'w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs text-[#191b23] placeholder:text-[#434654]/60 focus:bg-white focus:outline-none focus:border-[#004ac6] focus:ring-2 focus:ring-[#dbe1ff] transition-all';

  return (
    <div
      className="fixed inset-0 z-[9988] flex items-center justify-center p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewIcsNodeTitle"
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
        className={`relative z-10 w-full max-w-md max-h-[90vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#0B1220] border-[#1E293B] text-slate-100'
            : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23]'
        }`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between shrink-0 ${
            isDark
              ? 'bg-[#0F172A] border-[#1E293B]'
              : 'bg-white border-[#e2e8f0]'
          }`}
        >
          <h2
            id="viewIcsNodeTitle"
            className="text-lg font-semibold tracking-tight"
          >
            ICS Personnel Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details modal"
            className={`p-2 rounded-full border transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#0B1220] border-[#1E293B] text-slate-400 hover:text-white hover:bg-slate-800'
                : 'bg-[#f8fafc] border-[#e2e8f0] text-[#434654] hover:text-[#191b23] hover:bg-[#f3f3fd]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-4 overflow-y-auto">
          {/* Profile Summary Card */}
          <div
            className={`rounded-2xl border p-5 flex flex-col items-center text-center gap-3 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold overflow-hidden shadow-xs ${
                isDark
                  ? 'bg-[#004AC6] text-white'
                  : 'bg-[#003594] text-white'
              }`}
            >
              {viewState.card.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={viewState.card.avatarUrl}
                  alt={viewState.card.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{viewState.card.initials}</span>
              )}
            </div>

            <div>
              {viewState.card.roleTitle && (
                <div
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isDark ? 'text-sky-400' : 'text-[#003594]'
                  }`}
                >
                  {viewState.card.roleTitle}
                </div>
              )}
              <div className="text-lg font-bold mt-0.5">
                {viewState.card.name || viewState.card.roleTitle || 'Vacant'}
              </div>
              {viewState.card.subtitle && (
                <div
                  className={`text-xs mt-0.5 ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  {viewState.card.subtitle}
                </div>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                viewState.card.userId
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : isDark
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#e7eeff] text-[#003594]'
              }`}
            >
              {viewState.card.userId ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>MLS Registered User</span>
                </>
              ) : (
                <>
                  <PenLine className="w-3.5 h-3.5" />
                  <span>
                    {viewState.card.isManual
                      ? 'Manual Entry'
                      : 'ICS Roster Assignment'}
                  </span>
                </>
              )}
            </span>
          </div>

          {/* Assignment Metadata Card */}
          <div
            className={`rounded-2xl border p-4 flex flex-col gap-3 text-sm ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <GitFork
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  isDark ? 'text-sky-400' : 'text-[#004ac6]'
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`text-[11px] font-medium ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                >
                  Assigned Branch
                </span>
                <span className="font-semibold">{viewState.branchPath}</span>
              </div>
            </div>

            {viewState.card.division && (
              <div className="flex items-start gap-2.5">
                <Building2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isDark ? 'text-slate-400' : 'text-[#434654]'
                  }`}
                />
                <div className="flex flex-col">
                  <span
                    className={`text-[11px] font-medium ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  >
                    Division / Unit
                  </span>
                  <span>{viewState.card.division}</span>
                </div>
              </div>
            )}
          </div>

          {/* Contact Details Card */}
          <div
            className={`rounded-2xl border p-4 flex flex-col gap-3 text-sm ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-sky-400' : 'text-[#003594]'
                }`}
              >
                Contact Details
              </span>

              {isEditMode && !viewState.card.isVacant && !isEditingContact && (
                <button
                  type="button"
                  onClick={handleOpenContactEdit}
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#004AC6]/20 text-sky-300 hover:bg-[#004AC6]/35'
                      : 'bg-[#e7eeff] text-[#003594] hover:bg-[#dbe1ff]'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit Contact</span>
                </button>
              )}
            </div>

            {isEditingContact ? (
              <form
                onSubmit={handleSaveContact}
                noValidate
                className="flex flex-col gap-3"
              >
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="view-ics-primary-mobile"
                    className={`text-[11px] font-semibold ${
                      isDark ? 'text-slate-300' : 'text-[#434654]'
                    }`}
                  >
                    Primary Mobile Number{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="view-ics-primary-mobile"
                    type="tel"
                    value={primaryMobile}
                    onChange={(e) => {
                      setPrimaryMobile(e.target.value);
                      if (mobileError) setMobileError(null);
                    }}
                    placeholder="+63 9XX XXX XXXX"
                    className={`${inputClass} ${
                      mobileError ? 'border-rose-500' : ''
                    }`}
                  />
                  {mobileError && (
                    <span className="text-[11px] font-medium text-rose-500">
                      {mobileError}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="view-ics-secondary-mobile"
                    className={`text-[11px] font-semibold ${
                      isDark ? 'text-slate-300' : 'text-[#434654]'
                    }`}
                  >
                    Secondary Mobile Number{' '}
                    <span className="font-normal opacity-70">(Optional)</span>
                  </label>
                  <input
                    id="view-ics-secondary-mobile"
                    type="tel"
                    value={secondaryMobile}
                    onChange={(e) => setSecondaryMobile(e.target.value)}
                    placeholder="+63 9XX XXX XXXX"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="view-ics-email"
                    className={`text-[11px] font-semibold ${
                      isDark ? 'text-slate-300' : 'text-[#434654]'
                    }`}
                  >
                    Email Address{' '}
                    <span className="font-normal opacity-70">(Optional)</span>
                  </label>
                  <input
                    id="view-ics-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@pdrrmo.cebu.gov.ph"
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingContact(false);
                      setMobileError(null);
                    }}
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'border-[#1E293B] text-slate-300 hover:bg-slate-800'
                        : 'border-[#e2e8f0] text-[#434654] hover:bg-[#f3f3fd]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Primary Mobile Number */}
                <div className="flex items-start gap-2.5">
                  <Phone
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isDark ? 'text-sky-400' : 'text-[#004ac6]'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-[11px] font-medium ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      Primary Mobile Number
                    </span>
                    {viewState.card.primaryMobile ? (
                      <a
                        href={`tel:${viewState.card.primaryMobile}`}
                        className="font-semibold hover:underline break-all"
                      >
                        {viewState.card.primaryMobile}
                      </a>
                    ) : (
                      <span
                        className={`text-xs italic ${
                          isDark ? 'text-slate-500' : 'text-[#737685]'
                        }`}
                      >
                        Not provided
                      </span>
                    )}
                  </div>
                </div>

                {/* Secondary Mobile Number (Optional) */}
                <div className="flex items-start gap-2.5">
                  <Phone
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-[11px] font-medium ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      Secondary Mobile Number (Optional)
                    </span>
                    {viewState.card.secondaryMobile ? (
                      <a
                        href={`tel:${viewState.card.secondaryMobile}`}
                        className="font-medium hover:underline break-all"
                      >
                        {viewState.card.secondaryMobile}
                      </a>
                    ) : (
                      <span
                        className={`text-xs italic ${
                          isDark ? 'text-slate-500' : 'text-[#737685]'
                        }`}
                      >
                        Not provided
                      </span>
                    )}
                  </div>
                </div>

                {/* Email Address (Optional) */}
                <div className="flex items-start gap-2.5">
                  <Mail
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isDark ? 'text-slate-400' : 'text-[#434654]'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-[11px] font-medium ${
                        isDark ? 'text-slate-400' : 'text-[#434654]'
                      }`}
                    >
                      Email Address (Optional)
                    </span>
                    {viewState.card.email ? (
                      <a
                        href={`mailto:${viewState.card.email}`}
                        className="font-medium hover:underline break-all"
                      >
                        {viewState.card.email}
                      </a>
                    ) : (
                      <span
                        className={`text-xs italic ${
                          isDark ? 'text-slate-500' : 'text-[#737685]'
                        }`}
                      >
                        Not provided
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-4 border-t flex items-center justify-between gap-3 shrink-0 ${
            isDark
              ? 'border-[#1E293B] bg-[#0F172A]'
              : 'border-[#e2e8f0] bg-white'
          }`}
        >
          {isEditMode && !viewState.card.isVacant ? (
            <button
              type="button"
              onClick={() => {
                const id = viewState.card.id;
                onClose();
                onRemove(id);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                  : 'bg-[#ffdad6]/70 text-[#93000a] hover:bg-[#ffdad6]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
              isDark
                ? 'border-[#1E293B] bg-slate-900 text-slate-200 hover:bg-slate-800'
                : 'border-[#e2e8f0] bg-white text-[#191b23] hover:bg-[#f3f3fd]'
            }`}
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
