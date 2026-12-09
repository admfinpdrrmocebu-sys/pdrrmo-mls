'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  MoreVertical,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Users,
  MapPin,
  Building2,
  Phone,
  Mail,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { Skeleton } from '@/components/skeleton';
import {
  AffiliatedContactItem,
  DirectoryTab,
  LguContactItem,
  ProfileContactItem,
  SelectedContactView,
  getInitials,
} from './types';

const ITEMS_PER_PAGE = 10;
const SEARCH_DEBOUNCE_MS = 250;

interface ContactTableProps {
  activeTab: DirectoryTab;
  profiles: ProfileContactItem[];
  lguContacts: LguContactItem[];
  affiliatedContacts: AffiliatedContactItem[];
  isLoading: boolean;
  canManage: boolean;
  onView: (item: SelectedContactView) => void;
  onEdit: (item: Extract<SelectedContactView, { category: 'lgu' | 'affiliated' }>) => void;
  onDelete: (item: Extract<SelectedContactView, { category: 'lgu' | 'affiliated' }>) => void;
}

interface IndexedRow {
  row: SelectedContactView;
  searchText: string;
}

interface OpenMenuState {
  tab: DirectoryTab;
  item: SelectedContactView;
  top: number;
  left: number;
}

interface ContactTableRowProps {
  row: SelectedContactView;
  isDark: boolean;
  isMenuOpen: boolean;
  onView: (item: SelectedContactView) => void;
  onOpenMenu: (e: React.MouseEvent<HTMLButtonElement>, item: SelectedContactView) => void;
}

const ContactTableRow = React.memo(function ContactTableRow({
  row,
  isDark,
  isMenuOpen,
  onView,
  onOpenMenu,
}: ContactTableRowProps) {
  const isProfile = row.category === 'profiles';
  const isLgu = row.category === 'lgu';

  const col1Text = isProfile
    ? row.data.full_name
    : isLgu
    ? row.data.municipality_city
    : row.data.company_division;

  const col2Text = isProfile
    ? row.data.work_position?.trim() || row.data.position_title || '—'
    : row.data.contact_person;

  const contactNumber = isProfile
    ? row.data.mobile_number
    : row.data.contact_number;

  const email = row.data.email;

  return (
    <tr
      onClick={() => onView(row)}
      className={`transition-colors cursor-pointer ${
        isDark ? 'hover:bg-slate-800/50' : 'hover:bg-[#F8FAFC]'
      }`}
    >
      {/* Column 1: Name / Municipality / Company */}
      <td className="py-3.5 px-5 sm:px-6">
        <div className="flex items-center gap-3 min-w-[180px]">
          {isProfile ? (
            <div className="w-9 h-9 rounded-full bg-[#004AC6] text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
              {row.data.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={row.data.avatar_url}
                  alt={row.data.full_name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(row.data.full_name)
              )}
            </div>
          ) : (
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isLgu
                  ? isDark
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-emerald-50 text-emerald-600'
                  : isDark
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              {isLgu ? (
                <MapPin className="w-4 h-4" />
              ) : (
                <Building2 className="w-4 h-4" />
              )}
            </div>
          )}
          <div className="min-w-0">
            <p
              className={`font-bold text-sm truncate ${
                isDark ? 'text-slate-100' : 'text-[#1E293B]'
              }`}
            >
              {col1Text}
            </p>
            {isProfile && row.data.work_position?.trim() && (
              <p
                className={`text-[11px] truncate ${
                  isDark ? 'text-slate-400' : 'text-[#64748B]'
                }`}
              >
                {row.data.position_title}
              </p>
            )}
          </div>
        </div>
      </td>

      {/* Column 2: Position / Contact Person */}
      <td className="py-3.5 px-4">
        <span
          className={`text-sm font-medium ${
            isDark ? 'text-slate-200' : 'text-[#334155]'
          }`}
        >
          {col2Text}
        </span>
      </td>

      {/* Column 3: Contact Number */}
      <td className="py-3.5 px-4 whitespace-nowrap">
        {contactNumber?.trim() ? (
          <span
            className={`inline-flex items-center gap-1.5 text-sm font-medium ${
              isDark ? 'text-slate-200' : 'text-[#1E293B]'
            }`}
          >
            <Phone className="w-3.5 h-3.5 text-[#004AC6] shrink-0" />
            <span>{contactNumber.trim()}</span>
          </span>
        ) : (
          <span className="text-xs italic text-slate-400">Not set</span>
        )}
      </td>

      {/* Column 4: Email */}
      <td className="py-3.5 px-4">
        {email?.trim() ? (
          <span
            className={`inline-flex items-center gap-1.5 text-sm truncate max-w-[220px] ${
              isDark ? 'text-slate-300' : 'text-[#505F76]'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{email.trim()}</span>
          </span>
        ) : (
          <span className="text-xs italic text-slate-400">—</span>
        )}
      </td>

      {/* Column 5: 3-Dots Action Menu */}
      <td className="py-3.5 px-5 sm:px-6 text-right">
        <button
          type="button"
          onClick={(e) => onOpenMenu(e, row)}
          aria-label={`Actions for ${col1Text}`}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
            isMenuOpen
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
});

export const ContactTable = React.memo(function ContactTable({
  activeTab,
  profiles,
  lguContacts,
  affiliatedContacts,
  isLoading,
  canManage,
  onView,
  onEdit,
  onDelete,
}: ContactTableProps) {
  const { isDark } = useTheme();

  // Tab-scoped search & pagination state (avoids remounting DOM on tab switch)
  const [tabUiState, setTabUiState] = useState<{
    tab: DirectoryTab;
    searchInput: string;
    debouncedQuery: string;
    page: number;
  }>({ tab: activeTab, searchInput: '', debouncedQuery: '', page: 1 });

  const [openMenu, setOpenMenu] = useState<OpenMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const searchInput = tabUiState.tab === activeTab ? tabUiState.searchInput : '';
  const debouncedQuery = tabUiState.tab === activeTab ? tabUiState.debouncedQuery : '';
  const currentPage = tabUiState.tab === activeTab ? tabUiState.page : 1;
  const activeMenu = openMenu && openMenu.tab === activeTab ? openMenu : null;

  // Debounce search input cleanly scoped to activeTab
  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim().toLowerCase();
      setTabUiState((prev) => {
        if (prev.tab === activeTab && prev.debouncedQuery === normalized) {
          return prev;
        }
        return {
          tab: activeTab,
          searchInput,
          debouncedQuery: normalized,
          page: 1,
        };
      });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [activeTab, searchInput]);

  // Close floating 3-dots menu on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!activeMenu) return;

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
  }, [activeMenu]);

  // Pre-index lowercase searchable text per category (computed only when data arrays change)
  const indexedProfiles = useMemo<IndexedRow[]>(
    () =>
      profiles.map((data) => ({
        row: { category: 'profiles', data },
        searchText: [
          data.full_name,
          data.work_position,
          data.position_title,
          data.mobile_number,
          data.secondary_mobile_number,
          data.email,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      })),
    [profiles]
  );

  const indexedLgu = useMemo<IndexedRow[]>(
    () =>
      lguContacts.map((data) => ({
        row: { category: 'lgu', data },
        searchText: [
          data.municipality_city,
          data.contact_person,
          data.contact_number,
          data.secondary_contact_number,
          data.email,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      })),
    [lguContacts]
  );

  const indexedAffiliated = useMemo<IndexedRow[]>(
    () =>
      affiliatedContacts.map((data) => ({
        row: { category: 'affiliated', data },
        searchText: [
          data.company_division,
          data.contact_person,
          data.contact_number,
          data.secondary_contact_number,
          data.email,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      })),
    [affiliatedContacts]
  );

  // Fast single-string filter for the active tab
  const filteredRows = useMemo<SelectedContactView[]>(() => {
    const source =
      activeTab === 'profiles'
        ? indexedProfiles
        : activeTab === 'lgu'
        ? indexedLgu
        : indexedAffiliated;

    if (!debouncedQuery) return source.map((entry) => entry.row);
    return source
      .filter((entry) => entry.searchText.includes(debouncedQuery))
      .map((entry) => entry.row);
  }, [activeTab, indexedProfiles, indexedLgu, indexedAffiliated, debouncedQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const handleOpenMenu = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, item: SelectedContactView) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();

      setOpenMenu((prev) => {
        if (
          prev &&
          prev.tab === activeTab &&
          prev.item.category === item.category &&
          prev.item.data.id === item.data.id
        ) {
          return null;
        }

        const menuWidth = 176;
        const menuHeight = canManage && item.category !== 'profiles' ? 132 : 52;
        const spaceBelow = window.innerHeight - rect.bottom;
        const top =
          spaceBelow < menuHeight + 12
            ? Math.max(8, rect.top - menuHeight - 6)
            : rect.bottom + 6;
        const left = Math.max(
          8,
          Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth)
        );

        return { tab: activeTab, item, top, left };
      });
    },
    [activeTab, canManage]
  );

  const tabMeta =
    activeTab === 'profiles'
      ? {
          title: 'Profile Directory',
          subtitle: 'Registered system officers and personnel from active accounts',
          icon: Users,
          placeholder: 'Search name, position, contact number, or email...',
          col1: 'Name',
          col2: 'Position',
          emptyTitle: 'No personnel profiles found',
          emptyDesc: 'Try adjusting your search query.',
        }
      : activeTab === 'lgu'
      ? {
          title: 'LGU Contacts',
          subtitle: 'DRRM focal persons and provincial / municipal contact directory',
          icon: MapPin,
          placeholder: 'Search municipality/city, contact person, number, or email...',
          col1: 'Municipality / City',
          col2: 'Contact Person',
          emptyTitle: 'No LGU contacts yet',
          emptyDesc: canManage
            ? 'Click "Add LGU Contact" above to add DRRM or provincial contacts.'
            : 'No LGU contacts have been added yet.',
        }
      : {
          title: 'Affiliated Contacts',
          subtitle: 'Connected partner agencies, companies, and operational divisions',
          icon: Building2,
          placeholder: 'Search company/division, contact person, number, or email...',
          col1: 'Company / Division',
          col2: 'Contact Person',
          emptyTitle: 'No affiliated contacts yet',
          emptyDesc: canManage
            ? 'Click "Add Affiliated Contact" above to add connected partner contacts.'
            : 'No affiliated contacts have been added yet.',
        };

  const TabIcon = tabMeta.icon;
  const startIdx = filteredRows.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endIdx = Math.min(filteredRows.length, safePage * ITEMS_PER_PAGE);

  return (
    <div
      className={`rounded-[1.75rem] border shadow-sm overflow-hidden ${
        isDark ? 'bg-[#0F172A] border-[#1E293B]' : 'bg-white border-[#E2E8F0]'
      }`}
    >
      {/* Toolbar Header */}
      <div
        className={`p-5 sm:p-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
          isDark
            ? 'border-[#1E293B] bg-slate-900/60'
            : 'border-[#E2E8F0] bg-[#F8FAFC]/80'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center shrink-0">
            <TabIcon className="w-5 h-5" />
          </div>
          <div>
            <h2
              className={`text-base sm:text-lg font-bold ${
                isDark ? 'text-white' : 'text-[#1E293B]'
              }`}
            >
              {tabMeta.title}
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#505F76]'}`}>
              {tabMeta.subtitle} · {filteredRows.length}{' '}
              {filteredRows.length === 1 ? 'record' : 'records'}
            </p>
          </div>
        </div>

        {/* Debounced Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              const nextVal = e.target.value;
              setTabUiState((prev) => ({
                tab: activeTab,
                searchInput: nextVal,
                debouncedQuery: prev.tab === activeTab ? prev.debouncedQuery : '',
                page: 1,
              }));
            }}
            placeholder={tabMeta.placeholder}
            aria-label={`Search ${tabMeta.title}`}
            className={`w-full rounded-full py-2.5 pl-10 pr-9 text-xs sm:text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-[#004AC6]/20 ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6]'
                : 'bg-white border-[#E2E8F0] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#004AC6]'
            }`}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() =>
                setTabUiState({
                  tab: activeTab,
                  searchInput: '',
                  debouncedQuery: '',
                  page: 1,
                })
              }
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table Wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                isDark
                  ? 'border-[#1E293B] bg-slate-900/40 text-slate-400'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              <th className="py-3.5 px-5 sm:px-6">{tabMeta.col1}</th>
              <th className="py-3.5 px-4">{tabMeta.col2}</th>
              <th className="py-3.5 px-4">Contact Number</th>
              <th className="py-3.5 px-4">Email</th>
              <th className="py-3.5 px-5 sm:px-6 text-right">Action</th>
            </tr>
          </thead>

          <tbody
            className={`divide-y text-sm ${
              isDark ? 'divide-[#1E293B]' : 'divide-[#E2E8F0]/80'
            }`}
          >
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  <td className="py-4 px-5 sm:px-6">
                    <div className="flex items-center gap-3">
                      <Skeleton variant="circular" className="w-9 h-9" />
                      <Skeleton variant="rounded" className="h-4 w-36" />
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <Skeleton variant="rounded" className="h-4 w-32" />
                  </td>
                  <td className="py-4 px-4">
                    <Skeleton variant="rounded" className="h-4 w-28" />
                  </td>
                  <td className="py-4 px-4">
                    <Skeleton variant="rounded" className="h-4 w-40" />
                  </td>
                  <td className="py-4 px-5 sm:px-6 text-right">
                    <Skeleton variant="circular" className="w-8 h-8 ml-auto" />
                  </td>
                </tr>
              ))
            ) : paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-14 px-6 text-center">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-[#004AC6]/10 text-[#004AC6] flex items-center justify-center mb-3">
                    <TabIcon className="w-6 h-6" />
                  </div>
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-slate-200' : 'text-[#1E293B]'
                    }`}
                  >
                    {tabMeta.emptyTitle}
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      isDark ? 'text-slate-400' : 'text-[#64748B]'
                    }`}
                  >
                    {tabMeta.emptyDesc}
                  </p>
                </td>
              </tr>
            ) : (
              paginatedRows.map((row) => (
                <ContactTableRow
                  key={`${row.category}-${row.data.id}`}
                  row={row}
                  isDark={isDark}
                  isMenuOpen={
                    activeMenu?.item.category === row.category &&
                    activeMenu?.item.data.id === row.data.id
                  }
                  onView={onView}
                  onOpenMenu={handleOpenMenu}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoading && filteredRows.length > 0 && (
        <div
          className={`px-5 sm:px-6 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${
            isDark
              ? 'border-[#1E293B] bg-slate-900/40 text-slate-400'
              : 'border-[#E2E8F0] bg-[#F8FAFC]/60 text-[#505F76]'
          }`}
        >
          <p>
            Showing <span className="font-bold">{startIdx}</span>–
            <span className="font-bold">{endIdx}</span> of{' '}
            <span className="font-bold">{filteredRows.length}</span> entries
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              aria-label="Previous page"
              onClick={() =>
                setTabUiState((prev) => ({
                  tab: activeTab,
                  searchInput: prev.tab === activeTab ? prev.searchInput : '',
                  debouncedQuery: prev.tab === activeTab ? prev.debouncedQuery : '',
                  page: Math.max(1, safePage - 1),
                }))
              }
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800'
                  : 'border-[#E2E8F0] bg-white text-[#505F76] hover:text-[#004AC6] hover:bg-slate-50'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-bold">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              aria-label="Next page"
              onClick={() =>
                setTabUiState((prev) => ({
                  tab: activeTab,
                  searchInput: prev.tab === activeTab ? prev.searchInput : '',
                  debouncedQuery: prev.tab === activeTab ? prev.debouncedQuery : '',
                  page: Math.min(totalPages, safePage + 1),
                }))
              }
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800'
                  : 'border-[#E2E8F0] bg-white text-[#505F76] hover:text-[#004AC6] hover:bg-slate-50'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Portaled 3-Dots Action Menu */}
      {activeMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: activeMenu.top, left: activeMenu.left, width: 176 }}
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
                const target = activeMenu.item;
                setOpenMenu(null);
                onView(target);
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                isDark
                  ? 'hover:bg-slate-800 text-slate-200'
                  : 'hover:bg-slate-100 text-[#1E293B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 text-[#004AC6]" />
              <span>View Details</span>
            </button>

            {canManage && activeMenu.item.category !== 'profiles' && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = activeMenu.item;
                    setOpenMenu(null);
                    if (target.category !== 'profiles') {
                      onEdit(target);
                    }
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-slate-800 text-slate-200'
                      : 'hover:bg-slate-100 text-[#1E293B]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-500" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = activeMenu.item;
                    setOpenMenu(null);
                    if (target.category !== 'profiles') {
                      onDelete(target);
                    }
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-rose-500/15 text-rose-400'
                      : 'hover:bg-rose-50 text-rose-600'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
});
