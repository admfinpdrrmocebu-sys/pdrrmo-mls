'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Phone,
  Smartphone,
  Mail,
  MapPin,
  Building2,
  Briefcase,
  Shield,
  User,
  Clock,
  Calendar,
  Copy,
  Check,
  Pencil,
  Trash2,
  FileText,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import {
  SelectedContactView,
  formatContactDateTime,
  getInitials,
  resolveActorName,
} from './types';

interface ContactViewDrawerProps {
  selected: SelectedContactView | null;
  canManage: boolean;
  onClose: () => void;
  onEdit?: (target: SelectedContactView) => void;
  onDelete?: (target: SelectedContactView) => void;
}

export const ContactViewDrawer = React.memo(function ContactViewDrawer({
  selected,
  canManage,
  onClose,
  onEdit,
  onDelete,
}: ContactViewDrawerProps) {
  const { isDark } = useTheme();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Close drawer on Escape key
  useEffect(() => {
    if (!selected) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, onClose]);

  const handleCopy = async (fieldKey: string, value?: string | null) => {
    if (!value?.trim()) return;
    try {
      await navigator.clipboard.writeText(value.trim());
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const renderDetails = () => {
    if (!selected) return null;

    const isProfile = selected.category === 'profiles';
    const isLgu = selected.category === 'lgu';

    const title = isProfile
      ? selected.data.full_name
      : selected.data.contact_person;

    const subtitle = isProfile
      ? selected.data.work_position?.trim() || selected.data.position_title
      : isLgu
      ? selected.data.municipality_city
      : selected.data.company_division;

    const categoryBadge = isProfile
      ? 'Profile Directory'
      : isLgu
      ? 'LGU Contact'
      : 'Affiliated Contact';

    const primaryPhone = isProfile
      ? selected.data.mobile_number
      : selected.data.contact_number;

    const secondaryPhone = isProfile
      ? selected.data.secondary_mobile_number
      : selected.data.secondary_contact_number;

    const email = selected.data.email;

    const canMutateThis = canManage && !isProfile;

    const createdBy = !isProfile
      ? resolveActorName(selected.data.creator, selected.data.created_by_name)
      : null;

    const updatedBy = !isProfile
      ? selected.data.updater?.full_name?.trim() ||
        selected.data.updated_by_name?.trim() ||
        createdBy ||
        '—'
      : null;

    const cardClass = `rounded-2xl border p-4 sm:p-5 space-y-4 ${
      isDark
        ? 'bg-[#0F172A] border-[#1E293B]'
        : 'bg-[#F8FAFC] border-[#E2E8F0]'
    }`;

    const labelClass = `text-[11px] font-bold uppercase tracking-wider ${
      isDark ? 'text-slate-400' : 'text-[#64748B]'
    }`;

    const valueClass = `text-sm font-semibold break-words ${
      isDark ? 'text-slate-100' : 'text-[#1E293B]'
    }`;

    const mutedValueClass = `text-sm italic ${
      isDark ? 'text-slate-500' : 'text-[#94A3B8]'
    }`;

    const copyBtnClass = `p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
      isDark
        ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
        : 'border-[#E2E8F0] text-[#64748B] hover:text-[#004AC6] hover:bg-white'
    }`;

    return (
      <>
        {/* Drawer Header */}
        <div
          className={`px-5 sm:px-6 py-5 border-b flex items-start justify-between gap-3 ${
            isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#004AC6] text-white font-extrabold text-sm flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
              {isProfile && selected.data.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={selected.data.avatar_url}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(title)
              )}
            </div>
            <div className="min-w-0">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${
                  isProfile
                    ? isDark
                      ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                      : 'bg-blue-50 text-[#004AC6] border border-blue-200'
                    : isLgu
                    ? isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : isDark
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {categoryBadge}
              </span>
              <h2
                className={`text-lg font-extrabold tracking-tight truncate ${
                  isDark ? 'text-white' : 'text-[#1E293B]'
                }`}
              >
                {title}
              </h2>
              <p
                className={`text-xs font-medium truncate ${
                  isDark ? 'text-slate-400' : 'text-[#505F76]'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                : 'border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body — Two Category Cards */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* CARD 1: CONTACT INFORMATION */}
          <section className={cardClass}>
            <div className="flex items-center gap-2.5 pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h3
                  className={`text-sm font-bold ${
                    isDark ? 'text-white' : 'text-[#1E293B]'
                  }`}
                >
                  Contact Information
                </h3>
                <p
                  className={`text-[11px] ${
                    isDark ? 'text-slate-400' : 'text-[#64748B]'
                  }`}
                >
                  Primary identity, affiliation, and reachability details
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Organization / Municipality / Position */}
              {isProfile ? (
                <>
                  <div className="flex items-start gap-3">
                    <Briefcase className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Position</p>
                      <p
                        className={
                          selected.data.work_position?.trim()
                            ? valueClass
                            : mutedValueClass
                        }
                      >
                        {selected.data.work_position?.trim() || 'Not specified'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Shield className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>System Role</p>
                      <p className={valueClass}>
                        {selected.data.position_title || selected.data.role}
                      </p>
                    </div>
                  </div>

                  {selected.data.division && (
                    <div className="flex items-start gap-3">
                      <Building2 className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className={labelClass}>Division</p>
                        <p className={valueClass}>{selected.data.division}</p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    {isLgu ? (
                      <MapPin className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Building2 className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>
                        {isLgu ? 'Municipality / City' : 'Company / Division'}
                      </p>
                      <p className={valueClass}>
                        {isLgu
                          ? selected.data.municipality_city
                          : selected.data.company_division}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Contact Person</p>
                      <p className={valueClass}>
                        {selected.data.contact_person}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* Primary Contact Number */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <Smartphone className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className={labelClass}>Contact Number</p>
                    {primaryPhone?.trim() ? (
                      <a
                        href={`tel:${primaryPhone.trim()}`}
                        className={`${valueClass} hover:text-[#004AC6] transition-colors`}
                      >
                        {primaryPhone.trim()}
                      </a>
                    ) : (
                      <p className={mutedValueClass}>Not provided</p>
                    )}
                  </div>
                </div>
                {primaryPhone?.trim() && (
                  <button
                    type="button"
                    onClick={() => handleCopy('primaryPhone', primaryPhone)}
                    title="Copy contact number"
                    className={copyBtnClass}
                  >
                    {copiedField === 'primaryPhone' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Secondary Contact Number */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <Phone className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className={labelClass}>Secondary Contact Number</p>
                    {secondaryPhone?.trim() ? (
                      <a
                        href={`tel:${secondaryPhone.trim()}`}
                        className={`${valueClass} hover:text-[#004AC6] transition-colors`}
                      >
                        {secondaryPhone.trim()}
                      </a>
                    ) : (
                      <p className={mutedValueClass}>Not provided</p>
                    )}
                  </div>
                </div>
                {secondaryPhone?.trim() && (
                  <button
                    type="button"
                    onClick={() => handleCopy('secondaryPhone', secondaryPhone)}
                    title="Copy secondary contact number"
                    className={copyBtnClass}
                  >
                    {copiedField === 'secondaryPhone' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Email */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <Mail className="w-4 h-4 text-[#004AC6] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className={labelClass}>Email Address</p>
                    {email?.trim() ? (
                      <a
                        href={`mailto:${email.trim()}`}
                        className={`${valueClass} hover:text-[#004AC6] transition-colors break-all`}
                      >
                        {email.trim()}
                      </a>
                    ) : (
                      <p className={mutedValueClass}>Not provided</p>
                    )}
                  </div>
                </div>
                {email?.trim() && (
                  <button
                    type="button"
                    onClick={() => handleCopy('email', email)}
                    title="Copy email address"
                    className={copyBtnClass}
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* CARD 2: CREATION INFORMATION */}
          <section className={cardClass}>
            <div className="flex items-center gap-2.5 pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3
                  className={`text-sm font-bold ${
                    isDark ? 'text-white' : 'text-[#1E293B]'
                  }`}
                >
                  Creation Information
                </h3>
                <p
                  className={`text-[11px] ${
                    isDark ? 'text-slate-400' : 'text-[#64748B]'
                  }`}
                >
                  Audit trail of record creation and latest updates
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {!isProfile ? (
                <>
                  <div className="flex items-start gap-3">
                    <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Created By</p>
                      <p className={valueClass}>{createdBy}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Created At</p>
                      <p className={valueClass}>
                        {formatContactDateTime(selected.data.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Pencil className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Updated By (Latest)</p>
                      <p className={valueClass}>{updatedBy}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Last Updated At</p>
                      <p className={valueClass}>
                        {formatContactDateTime(selected.data.updated_at)}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Account Created At</p>
                      <p className={valueClass}>
                        {formatContactDateTime(selected.data.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Last Profile Update</p>
                      <p className={valueClass}>
                        {formatContactDateTime(selected.data.updated_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Shield className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={labelClass}>Account Status</p>
                      <span
                        className={`inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          selected.data.is_active
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-500/15 text-slate-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            selected.data.is_active
                              ? 'bg-emerald-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        {selected.data.is_active ? 'Active Personnel' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Footer Actions (Full Access only for manual contacts) */}
        {canMutateThis && (
          <div
            className={`px-5 sm:px-6 py-4 border-t flex items-center gap-2.5 ${
              isDark
                ? 'border-[#1E293B] bg-[#0B1220]'
                : 'border-[#E2E8F0] bg-[#F8FAFC]'
            }`}
          >
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(selected)}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#004AC6] hover:bg-[#003896] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Contact</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(selected)}
                className={`py-2.5 px-4 rounded-full text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isDark
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                    : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <AnimatePresence>
      {selected && (
        <div
          className="fixed inset-0 z-[9980] flex justify-end print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Contact Details"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          {/* Slide-over Side Modal */}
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
            {renderDetails()}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
});

export default ContactViewDrawer;
