'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudLightning,
  Compass,
  Droplets,
  Flame,
  Mountain,
  Pencil,
  Plus,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  formatEocDateTime,
  getAlertBadgeClasses,
  getCurrentLocalDateInput,
  getCurrentLocalTimeInput,
  getStatusBadgeClasses,
  type EocAlertCode,
  type EocRecord,
  type EocStatus,
} from './types';

export interface AddDisasterModalProps {
  isOpen: boolean;
  isDark: boolean;
  nextDisasterId: string;
  suggestedCodePrefix: string;
  defaultActivatedBy: string;
  onClose: () => void;
  onSubmit: (record: EocRecord) => void;
}

export interface DisasterUpdatePayload {
  codeName: string;
  type: string;
  status: EocStatus;
  alertCode: EocAlertCode;
}

export interface EditDisasterModalProps {
  editingRecord: EocRecord | null;
  isDark: boolean;
  onClose: () => void;
  onSubmit: (disasterId: string, updates: DisasterUpdatePayload) => void;
}

type DropdownKey = 'type' | 'status' | 'alertCode';

interface ChoiceOption {
  value: string;
  label: string;
  subtitle: string;
  badge: string;
  badgeClass: string;
  iconBgClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CUSTOM_TYPE_VALUE = '__custom__';

const DISASTER_TYPE_OPTIONS: readonly ChoiceOption[] = [
  {
    value: 'Typhoon / Flood',
    label: 'Typhoon / Flood',
    subtitle: 'TCWS alerts, heavy rainfall & inundation',
    badge: 'Weather',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    iconBgClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    icon: Wind,
  },
  {
    value: 'Earthquake',
    label: 'Earthquake',
    subtitle: 'Seismic shaking, fault activity & aftershocks',
    badge: 'Seismic',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    iconBgClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    icon: Activity,
  },
  {
    value: 'Tropical Cyclone',
    label: 'Tropical Cyclone',
    subtitle: 'Tropical depression, storm & gale force winds',
    badge: 'Cyclone',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    iconBgClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    icon: CloudLightning,
  },
  {
    value: 'Storm Surge',
    label: 'Storm Surge',
    subtitle: 'Coastal wave inundation & shoreline risk',
    badge: 'Marine',
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    iconBgClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
    icon: Waves,
  },
  {
    value: 'Flooding / Flash Flood',
    label: 'Flooding / Flash Flood',
    subtitle: 'River overflow & urban drainage flooding',
    badge: 'Hydro',
    badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    iconBgClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    icon: Droplets,
  },
  {
    value: 'Landslide',
    label: 'Landslide',
    subtitle: 'Slope failure, mudslide & road obstruction',
    badge: 'Geo',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    iconBgClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
    icon: Mountain,
  },
  {
    value: 'Fire Incident',
    label: 'Fire Incident',
    subtitle: 'Structural, grass, or industrial fire alarm',
    badge: 'Fire',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    iconBgClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    icon: Flame,
  },
  {
    value: 'Volcanic Activity',
    label: 'Volcanic Activity',
    subtitle: 'Ashfall, unrest & alert level escalation',
    badge: 'Hazard',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300',
    iconBgClass: 'bg-red-500/15 text-red-600 dark:text-red-300',
    icon: AlertTriangle,
  },
  {
    value: 'Tsunami Advisory',
    label: 'Tsunami Advisory',
    subtitle: 'Coastal surge warning & evacuation standby',
    badge: 'Coastal',
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    iconBgClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-300',
    icon: Compass,
  },
  {
    value: CUSTOM_TYPE_VALUE,
    label: 'Other (Specify Type)',
    subtitle: 'Enter a custom disaster classification',
    badge: 'Custom',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
    iconBgClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    icon: SlidersHorizontal,
  },
];

function getStatusOptions(isDark: boolean): ChoiceOption[] {
  return [
    {
      value: 'Ongoing',
      label: 'Ongoing',
      subtitle: 'Active command center currently in operation',
      badge: 'Active',
      badgeClass: getStatusBadgeClasses('Ongoing', isDark),
      iconBgClass: isDark
        ? 'bg-[#004AC6]/25 text-sky-300'
        : 'bg-[#dbe1ff] text-[#004ac6]',
      icon: Radio,
    },
    {
      value: 'Completed',
      label: 'Completed',
      subtitle: 'Demobilized and closed EOC activation',
      badge: 'Archived',
      badgeClass: getStatusBadgeClasses('Completed', isDark),
      iconBgClass: isDark
        ? 'bg-slate-800 text-slate-300'
        : 'bg-[#d4e3ff]/80 text-[#39485e]',
      icon: CheckCircle2,
    },
  ];
}

function getAlertCodeOptions(isDark: boolean): ChoiceOption[] {
  return [
    {
      value: 'Code Red',
      label: 'Code Red',
      subtitle: 'Full EOC activation & highest emergency alert',
      badge: 'Red Alert',
      badgeClass: getAlertBadgeClasses('Code Red', isDark),
      iconBgClass: isDark
        ? 'bg-rose-500/20 text-rose-300'
        : 'bg-[#ffdad6] text-[#93000a]',
      icon: ShieldAlert,
    },
    {
      value: 'Code Blue',
      label: 'Code Blue',
      subtitle: 'Heightened monitoring & partial EOC activation',
      badge: 'Blue Alert',
      badgeClass: getAlertBadgeClasses('Code Blue', isDark),
      iconBgClass: isDark
        ? 'bg-blue-500/20 text-blue-300'
        : 'bg-[#d4e3ff] text-[#003594]',
      icon: Shield,
    },
    {
      value: 'Code White',
      label: 'Code White',
      subtitle: 'Normal monitoring & standard standby readiness',
      badge: 'White Alert',
      badgeClass: getAlertBadgeClasses('Code White', isDark),
      iconBgClass: isDark
        ? 'bg-slate-800 text-slate-300'
        : 'bg-[#e2e2ec] text-[#191b23]',
      icon: ShieldCheck,
    },
  ];
}

interface ChoiceCardDropdownProps {
  id: string;
  label: string;
  required?: boolean;
  isDark: boolean;
  options: readonly ChoiceOption[];
  value: string;
  isOpen: boolean;
  error?: string;
  onToggle: () => void;
  onSelect: (value: string) => void;
  onClose: () => void;
}

function ChoiceCardDropdown({
  id,
  label,
  required,
  isDark,
  options,
  value,
  isOpen,
  error,
  onToggle,
  onSelect,
  onClose,
}: ChoiceCardDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  } | null>(null);

  const selected = options.find((opt) => opt.value === value) ?? options[0];
  const SelectedIcon = selected.icon;

  // Position portaled menu relative to trigger button
  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const viewportW = window.innerWidth;
      const spaceBelow = viewportH - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const desiredMaxH = 290;
      const openUp = spaceBelow < 210 && spaceAbove > spaceBelow;
      const availableH = Math.max(150, Math.min(desiredMaxH, openUp ? spaceAbove : spaceBelow));
      const width = Math.min(rect.width, viewportW - 24);
      const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;

      setCoords({ top, left, width, maxHeight: availableH, openUp });
    };

    updatePosition();

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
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
  }, [isOpen, onClose]);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={`text-xs font-semibold ${
          isDark ? 'text-slate-300' : 'text-[#434654]'
        }`}
      >
        {label} {required && <span className="text-rose-500">*</span>}
      </label>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`w-full rounded-2xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
          isDark
            ? isOpen
              ? 'bg-slate-900 border-[#004AC6] ring-2 ring-[#004AC6]/30 text-slate-100'
              : 'bg-slate-900 border-slate-700 hover:border-slate-600 text-slate-100'
            : isOpen
            ? 'bg-white border-[#004ac6] ring-2 ring-[#dbe1ff] text-[#191b23]'
            : 'bg-[#f8fafc] border-[#e2e8f0] hover:bg-white hover:border-[#cbd5e1] text-[#191b23]'
        } ${error ? 'border-rose-500' : ''}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${selected.iconBgClass}`}
          >
            <SelectedIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold truncate">
                {selected.label}
              </span>
              <span
                className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${selected.badgeClass}`}
              >
                {selected.badge}
              </span>
            </div>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-400' : 'text-[#434654]'
              }`}
            >
              {selected.subtitle}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          } ${isDark ? 'text-slate-400' : 'text-[#434654]'}`}
        />
      </button>

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

      {isOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <motion.div
            ref={menuRef}
            role="listbox"
            aria-labelledby={id}
            initial={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            style={{
              position: 'fixed',
              left: coords.left,
              width: coords.width,
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              maxHeight: coords.maxHeight,
            }}
            className={`z-[9995] rounded-2xl border shadow-2xl overflow-y-auto p-2 flex flex-col gap-1.5 ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                : 'bg-white border-[#e2e8f0] text-[#191b23]'
            }`}
          >
            {options.map((opt) => {
              const Icon = opt.icon;
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                  className={`w-full rounded-xl border p-2.5 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-[#004AC6]/15 border-[#004AC6]/50'
                        : 'bg-[#f3f6ff] border-[#004ac6]/40 shadow-2xs'
                      : isDark
                      ? 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                      : 'bg-[#f8fafc]/70 border-[#e2e8f0]/80 hover:bg-[#f3f3fd] hover:border-[#cbd5e1]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${opt.iconBgClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold leading-tight">
                          {opt.label}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${opt.badgeClass}`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] leading-snug mt-0.5 ${
                          isDark ? 'text-slate-400' : 'text-[#434654]'
                        }`}
                      >
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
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
          </motion.div>,
          document.body
        )}
    </div>
  );
}

interface FormErrors {
  codeName?: string;
  type?: string;
}

export function AddDisasterModal({
  isOpen,
  isDark,
  nextDisasterId,
  suggestedCodePrefix,
  defaultActivatedBy,
  onClose,
  onSubmit,
}: AddDisasterModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <DisasterModalContent
          mode="add"
          isDark={isDark}
          nextDisasterId={nextDisasterId}
          suggestedCodePrefix={suggestedCodePrefix}
          defaultActivatedBy={defaultActivatedBy}
          onClose={onClose}
          onAdd={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

export function EditDisasterModal({
  editingRecord,
  isDark,
  onClose,
  onSubmit,
}: EditDisasterModalProps) {
  return (
    <AnimatePresence>
      {editingRecord && (
        <DisasterModalContent
          key={editingRecord.id}
          mode="edit"
          editingRecord={editingRecord}
          isDark={isDark}
          onClose={onClose}
          onEdit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

interface DisasterModalContentProps {
  mode: 'add' | 'edit';
  isDark: boolean;
  editingRecord?: EocRecord;
  nextDisasterId?: string;
  suggestedCodePrefix?: string;
  defaultActivatedBy?: string;
  onClose: () => void;
  onAdd?: (record: EocRecord) => void;
  onEdit?: (disasterId: string, updates: DisasterUpdatePayload) => void;
}

function DisasterModalContent({
  mode,
  isDark,
  editingRecord,
  nextDisasterId = '',
  suggestedCodePrefix = '',
  defaultActivatedBy = '',
  onClose,
  onAdd,
  onEdit,
}: DisasterModalContentProps) {
  const isEdit = mode === 'edit' && Boolean(editingRecord);
  const initialMatchedType = editingRecord
    ? DISASTER_TYPE_OPTIONS.find(
        (opt) => opt.value !== CUSTOM_TYPE_VALUE && opt.value === editingRecord.type
      )
    : undefined;

  const [codeName, setCodeName] = useState(
    editingRecord ? editingRecord.codeName : `${suggestedCodePrefix} · `
  );
  const [selectedType, setSelectedType] = useState<string>(
    editingRecord
      ? initialMatchedType
        ? initialMatchedType.value
        : CUSTOM_TYPE_VALUE
      : DISASTER_TYPE_OPTIONS[0].value
  );
  const [customType, setCustomType] = useState(
    editingRecord && !initialMatchedType ? editingRecord.type : ''
  );
  const [status, setStatus] = useState<EocStatus>(
    editingRecord ? editingRecord.status : 'Ongoing'
  );
  const [alertCode, setAlertCode] = useState<EocAlertCode>(
    editingRecord ? editingRecord.alertCode : 'Code Blue'
  );
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const statusOptions = getStatusOptions(isDark);
  const alertCodeOptions = getAlertCodeOptions(isDark);

  // Close open dropdown first on Escape, otherwise close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openDropdown) {
        setOpenDropdown(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openDropdown, onClose]);

  const resolvedType =
    selectedType === CUSTOM_TYPE_VALUE ? customType.trim() : selectedType;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedCodeName = codeName.trim();
    const cleanedSuffix = isEdit
      ? trimmedCodeName
      : trimmedCodeName
          .replace(new RegExp(`^${suggestedCodePrefix}\\s*·?\\s*`, 'i'), '')
          .trim();

    const nextErrors: FormErrors = {};
    if (!trimmedCodeName || !cleanedSuffix) {
      nextErrors.codeName = 'Please enter a disaster name (e.g. Typhoon Carina).';
    }
    if (!resolvedType) {
      nextErrors.type = 'Please select or specify a disaster type.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (isEdit && editingRecord && onEdit) {
      onEdit(editingRecord.id, {
        codeName: trimmedCodeName,
        type: resolvedType,
        status,
        alertCode,
      });
      onClose();
      return;
    }

    // Activation Information is automatically populated upon creation
    const nowTimestamp = formatEocDateTime(
      getCurrentLocalDateInput(),
      getCurrentLocalTimeInput()
    );

    onAdd?.({
      id: nextDisasterId,
      disasterCode: nextDisasterId,
      codeName: trimmedCodeName,
      type: resolvedType,
      status,
      alertCode,
      activatedAt: nowTimestamp,
      updatedAt: nowTimestamp,
      activatedBy: defaultActivatedBy,
    });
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
      className="fixed inset-0 z-[9985] flex items-center justify-center p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disasterModalTitle"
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

      {/* Centered Modal */}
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
              {isEdit ? (
                <Pencil className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="disasterModalTitle"
                className="text-lg sm:text-xl font-semibold tracking-tight truncate"
              >
                {isEdit ? 'Edit Disaster' : 'Add Disaster'}
              </h2>
              <p
                className={`text-xs truncate ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              >
                {isEdit
                  ? `Update disaster details for ${
                      editingRecord?.disasterCode || editingRecord?.id
                    }`
                  : 'Register a new provincial EOC disaster activation record'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEdit ? 'Close Edit Disaster modal' : 'Close Add Disaster modal'}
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
          id="disaster-modal-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-5"
          noValidate
        >
          {/* Disaster Information Card (No ID banner; Activation Info is auto-captured) */}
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
              <span className="text-base font-semibold">
                Disaster Information
              </span>
            </div>

            {/* Code Name */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="eoc-code-name" className={labelClass}>
                Code Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="eoc-code-name"
                type="text"
                value={codeName}
                onChange={(e) => {
                  setCodeName(e.target.value);
                  if (errors.codeName) {
                    setErrors((prev) => ({ ...prev, codeName: undefined }));
                  }
                }}
                placeholder={`${suggestedCodePrefix} · Typhoon Name`}
                className={inputBaseClass}
                autoFocus
              />
              {errors.codeName && (
                <p className="text-xs text-rose-500 font-medium">
                  {errors.codeName}
                </p>
              )}
            </div>

            {/* Type (Choice Card Dropdown) */}
            <div className="flex flex-col gap-2">
              <ChoiceCardDropdown
                id="eoc-disaster-type"
                label="Type"
                required
                isDark={isDark}
                options={DISASTER_TYPE_OPTIONS}
                value={selectedType}
                isOpen={openDropdown === 'type'}
                error={selectedType !== CUSTOM_TYPE_VALUE ? errors.type : undefined}
                onToggle={() =>
                  setOpenDropdown((prev) => (prev === 'type' ? null : 'type'))
                }
                onSelect={(val) => {
                  setSelectedType(val);
                  if (errors.type) {
                    setErrors((prev) => ({ ...prev, type: undefined }));
                  }
                }}
                onClose={() =>
                  setOpenDropdown((prev) => (prev === 'type' ? null : prev))
                }
              />

              {selectedType === CUSTOM_TYPE_VALUE && (
                <div className="flex flex-col gap-1">
                  <input
                    type="text"
                    value={customType}
                    onChange={(e) => {
                      setCustomType(e.target.value);
                      if (errors.type) {
                        setErrors((prev) => ({ ...prev, type: undefined }));
                      }
                    }}
                    placeholder="Enter custom disaster type..."
                    className={inputBaseClass}
                  />
                  {errors.type && (
                    <p className="text-xs text-rose-500 font-medium">
                      {errors.type}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Status (Choice Card Dropdown) */}
            <ChoiceCardDropdown
              id="eoc-status"
              label="Status"
              isDark={isDark}
              options={statusOptions}
              value={status}
              isOpen={openDropdown === 'status'}
              onToggle={() =>
                setOpenDropdown((prev) => (prev === 'status' ? null : 'status'))
              }
              onSelect={(val) => setStatus(val as EocStatus)}
              onClose={() =>
                setOpenDropdown((prev) => (prev === 'status' ? null : prev))
              }
            />

            {/* Alert Code (Choice Card Dropdown) */}
            <ChoiceCardDropdown
              id="eoc-alert-code"
              label="Alert Code"
              isDark={isDark}
              options={alertCodeOptions}
              value={alertCode}
              isOpen={openDropdown === 'alertCode'}
              onToggle={() =>
                setOpenDropdown((prev) =>
                  prev === 'alertCode' ? null : 'alertCode'
                )
              }
              onSelect={(val) => setAlertCode(val as EocAlertCode)}
              onClose={() =>
                setOpenDropdown((prev) => (prev === 'alertCode' ? null : prev))
              }
            />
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
            form="disaster-modal-form"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#004ac6] hover:bg-[#003594] text-white text-sm font-medium transition-all duration-200 active:scale-95 shadow-xs cursor-pointer"
          >
            {isEdit ? (
              <>
                <Check className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Disaster</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
