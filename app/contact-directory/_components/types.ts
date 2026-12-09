export type DirectoryTab = 'profiles' | 'lgu' | 'affiliated';
export type ManualContactCategory = 'lgu' | 'affiliated';

export interface ProfileAuditActor {
  id?: string;
  full_name?: string | null;
  position_title?: string | null;
}

export interface ProfileContactItem {
  id: string;
  full_name: string;
  email: string;
  position_title: string;
  work_position?: string | null;
  mobile_number?: string | null;
  secondary_mobile_number?: string | null;
  division?: string | null;
  role: string;
  avatar_url?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface LguContactItem {
  id: string;
  municipality_city: string;
  contact_person: string;
  contact_number: string;
  secondary_contact_number?: string | null;
  email?: string | null;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  created_at: string;
  updated_at: string;
  creator?: ProfileAuditActor | null;
  updater?: ProfileAuditActor | null;
}

export interface AffiliatedContactItem {
  id: string;
  company_division: string;
  contact_person: string;
  contact_number: string;
  secondary_contact_number?: string | null;
  email?: string | null;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  created_at: string;
  updated_at: string;
  creator?: ProfileAuditActor | null;
  updater?: ProfileAuditActor | null;
}

export type SelectedContactView =
  | { category: 'profiles'; data: ProfileContactItem }
  | { category: 'lgu'; data: LguContactItem }
  | { category: 'affiliated'; data: AffiliatedContactItem };

export type EditingContactTarget =
  | { category: 'lgu'; data: LguContactItem | null }
  | { category: 'affiliated'; data: AffiliatedContactItem | null };

export type DeletingContactTarget =
  | { category: 'lgu'; data: LguContactItem }
  | { category: 'affiliated'; data: AffiliatedContactItem };

export interface ContactFormValues {
  organization: string;
  contact_person: string;
  contact_number: string;
  secondary_contact_number: string;
  email: string;
}

export function formatContactDateTime(iso?: string | null): string {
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

export function getInitials(name?: string | null): string {
  if (!name?.trim()) return 'CT';
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function isValidContactPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidOptionalEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export const CONTACT_PROFILE_SELECT =
  'id, full_name, email, position_title, work_position, mobile_number, secondary_mobile_number, division, role, avatar_url, is_active, created_at, updated_at';

export const LGU_CONTACT_SELECT =
  'id, municipality_city, contact_person, contact_number, secondary_contact_number, email, created_by, created_by_name, updated_by, updated_by_name, created_at, updated_at, creator:created_by(id, full_name, position_title), updater:updated_by(id, full_name, position_title)';

export const AFFILIATED_CONTACT_SELECT =
  'id, company_division, contact_person, contact_number, secondary_contact_number, email, created_by, created_by_name, updated_by, updated_by_name, created_at, updated_at, creator:created_by(id, full_name, position_title), updater:updated_by(id, full_name, position_title)';

export function computeContactDirectorySignature(
  profiles: ProfileContactItem[],
  lguContacts: LguContactItem[],
  affiliatedContacts: AffiliatedContactItem[]
): string {
  const pSig = profiles
    .map(
      (p) =>
        `${p.id}|${p.full_name}|${p.work_position ?? ''}|${p.position_title}|${p.mobile_number ?? ''}|${p.secondary_mobile_number ?? ''}|${p.email}|${p.avatar_url ?? ''}|${p.updated_at ?? ''}`
    )
    .join(';');
  const lSig = lguContacts
    .map(
      (c) =>
        `${c.id}|${c.municipality_city}|${c.contact_person}|${c.contact_number}|${c.secondary_contact_number ?? ''}|${c.email ?? ''}|${c.updated_at}`
    )
    .join(';');
  const aSig = affiliatedContacts
    .map(
      (c) =>
        `${c.id}|${c.company_division}|${c.contact_person}|${c.contact_number}|${c.secondary_contact_number ?? ''}|${c.email ?? ''}|${c.updated_at}`
    )
    .join(';');
  return `${profiles.length}:${pSig}#${lguContacts.length}:${lSig}#${affiliatedContacts.length}:${aSig}`;
}

export function resolveActorName(
  actor?: ProfileAuditActor | null,
  fallbackName?: string | null
): string {
  if (actor?.full_name?.trim()) return actor.full_name.trim();
  if (fallbackName?.trim()) return fallbackName.trim();
  return 'System';
}
