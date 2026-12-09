'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  MapPin,
  Building2,
  User,
  Smartphone,
  Phone,
  Mail,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import {
  ContactFormValues,
  DeletingContactTarget,
  EditingContactTarget,
  isValidContactPhone,
  isValidOptionalEmail,
} from './types';

interface ContactFormModalProps {
  target: EditingContactTarget | null;
  areaSuggestions: string[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: ContactFormValues) => Promise<void>;
}

function buildInitialValues(target: EditingContactTarget | null): ContactFormValues {
  if (!target?.data) {
    return {
      organization: '',
      contact_person: '',
      contact_number: '',
      secondary_contact_number: '',
      email: '',
    };
  }

  if (target.category === 'lgu') {
    return {
      organization: target.data.municipality_city || '',
      contact_person: target.data.contact_person || '',
      contact_number: target.data.contact_number || '',
      secondary_contact_number: target.data.secondary_contact_number || '',
      email: target.data.email || '',
    };
  }

  return {
    organization: target.data.company_division || '',
    contact_person: target.data.contact_person || '',
    contact_number: target.data.contact_number || '',
    secondary_contact_number: target.data.secondary_contact_number || '',
    email: target.data.email || '',
  };
}

function ContactFormInner({
  target,
  areaSuggestions,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  target: EditingContactTarget;
  areaSuggestions: string[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: ContactFormValues) => Promise<void>;
}) {
  const { isDark } = useTheme();
  const [values, setValues] = useState<ContactFormValues>(() => buildInitialValues(target));
  const [formError, setFormError] = useState<string | null>(null);

  const isLgu = target.category === 'lgu';
  const isEditing = Boolean(target.data);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedOrg = values.organization.trim();
    const trimmedPerson = values.contact_person.trim();
    const trimmedPhone = values.contact_number.trim();
    const trimmedSecondary = values.secondary_contact_number.trim();
    const trimmedEmail = values.email.trim();

    if (!trimmedOrg) {
      setFormError(
        isLgu
          ? 'Municipality / City is required.'
          : 'Company / Division is required.'
      );
      return;
    }

    if (!trimmedPerson) {
      setFormError('Contact Person is required.');
      return;
    }

    if (!isValidContactPhone(trimmedPhone)) {
      setFormError('Please enter a valid primary contact number (7–15 digits).');
      return;
    }

    if (trimmedSecondary && !isValidContactPhone(trimmedSecondary)) {
      setFormError('Please enter a valid secondary contact number or leave it blank.');
      return;
    }

    if (!isValidOptionalEmail(trimmedEmail)) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }

    await onSubmit({
      organization: trimmedOrg,
      contact_person: trimmedPerson,
      contact_number: trimmedPhone,
      secondary_contact_number: trimmedSecondary,
      email: trimmedEmail,
    });
  };

  const inputClass = `w-full rounded-full py-2.5 pl-10 pr-4 text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-[#004AC6]/20 ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6]'
      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#004AC6] focus:bg-white'
  }`;

  const labelClass = `text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#505F76]'}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 12 }}
      transition={{ duration: 0.2 }}
      className={`relative z-10 w-full max-w-lg rounded-3xl shadow-2xl border overflow-hidden ${
        isDark
          ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
          : 'bg-white border-[#E2E8F0] text-[#1E293B]'
      }`}
    >
      {/* Header */}
      <div
        className={`px-6 py-4 border-b flex items-center justify-between gap-3 ${
          isDark ? 'border-[#1E293B]' : 'border-[#E2E8F0]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center shrink-0">
            {isLgu ? <MapPin className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight">
              {isEditing ? 'Edit' : 'Add'} {isLgu ? 'LGU Contact' : 'Affiliated Contact'}
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
              {isLgu
                ? 'DRRM focal person or provincial LGU directory entry'
                : 'Connected agency, company, or partner division contact'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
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

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Municipality/City OR Company/Division */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-org" className={labelClass}>
            {isLgu ? 'Municipality / City' : 'Company / Division'}{' '}
            <span className="text-rose-500">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-slate-400 pointer-events-none">
              {isLgu ? <MapPin className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
            </span>
            <input
              id="contact-org"
              type="text"
              required
              list={isLgu ? 'lgu-municipality-suggestions' : undefined}
              value={values.organization}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, organization: e.target.value }))
              }
              placeholder={
                isLgu
                  ? 'e.g., Cebu City, Argao, Provincial DRRMO'
                  : 'e.g., OCD Region VII, PAGASA Mactan, PCG Cebu'
              }
              className={inputClass}
            />
            {isLgu && areaSuggestions.length > 0 && (
              <datalist id="lgu-municipality-suggestions">
                {areaSuggestions.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            )}
          </div>
        </div>

        {/* Contact Person */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-person" className={labelClass}>
            Contact Person <span className="text-rose-500">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-slate-400 pointer-events-none">
              <User className="w-4 h-4" />
            </span>
            <input
              id="contact-person"
              type="text"
              required
              value={values.contact_person}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, contact_person: e.target.value }))
              }
              placeholder="Full name of contact person"
              className={inputClass}
            />
          </div>
        </div>

        {/* Primary & Secondary Numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-phone" className={labelClass}>
              Contact Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-slate-400 pointer-events-none">
                <Smartphone className="w-4 h-4" />
              </span>
              <input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                required
                value={values.contact_number}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, contact_number: e.target.value }))
                }
                placeholder="09XX XXX XXXX"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-secondary-phone" className={labelClass}>
              Secondary Contact{' '}
              <span className="text-[11px] font-medium text-slate-400">(Optional)</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-slate-400 pointer-events-none">
                <Phone className="w-4 h-4" />
              </span>
              <input
                id="contact-secondary-phone"
                type="tel"
                inputMode="tel"
                value={values.secondary_contact_number}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    secondary_contact_number: e.target.value,
                  }))
                }
                placeholder="09XX XXX XXXX"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-email" className={labelClass}>
            Email Address{' '}
            <span className="text-[11px] font-medium text-slate-400">(Optional)</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-slate-400 pointer-events-none">
              <Mail className="w-4 h-4" />
            </span>
            <input
              id="contact-email"
              type="email"
              value={values.email}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="contact@agency.gov.ph"
              className={inputClass}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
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
            className="px-5 py-2.5 rounded-full bg-[#004AC6] hover:bg-[#003896] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isEditing ? 'Save Changes' : 'Add Contact'}</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export const ContactFormModal = React.memo(function ContactFormModal({
  target,
  areaSuggestions,
  isSubmitting,
  onClose,
  onSubmit,
}: ContactFormModalProps) {
  const modalKey = target ? `${target.category}-${target.data?.id ?? 'new'}` : 'closed';

  return (
    <AnimatePresence>
      {target && (
        <div
          className="fixed inset-0 z-[9985] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isSubmitting ? undefined : onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <ContactFormInner
            key={modalKey}
            target={target}
            areaSuggestions={areaSuggestions}
            isSubmitting={isSubmitting}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        </div>
      )}
    </AnimatePresence>
  );
});

export default ContactFormModal;

interface ContactDeleteModalProps {
  target: DeletingContactTarget | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const ContactDeleteModal = React.memo(function ContactDeleteModal({
  target,
  isDeleting,
  onClose,
  onConfirm,
}: ContactDeleteModalProps) {
  const { isDark } = useTheme();

  return (
    <AnimatePresence>
      {target && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isDeleting ? undefined : onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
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
            <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-500 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold">Remove Contact?</h3>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#505F76]'}`}>
                Are you sure you want to remove{' '}
                <span className="font-bold text-rose-500">
                  {target.data.contact_person}
                </span>{' '}
                (
                {target.category === 'lgu'
                  ? target.data.municipality_city
                  : target.data.company_division}
                ) from the Contact Directory?
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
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
                onClick={onConfirm}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Remove</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
});
