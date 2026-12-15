'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Filter,
  Grid2x2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Scan,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  IcsAddTarget,
  IcsChartData,
  IcsPersonCard,
} from '@/app/eoc-management/_components/ics-types';
import {
  BranchAddTrigger,
  IcsBranchPill,
  IcsCardActionMenu,
  IcsHighlightedCardsContext,
  IcsNodeCard,
  type ActiveCardMenuState,
} from './ics-node-card';

type RoleFilterKey =
  | 'all'
  | 'imt'
  | 'eoc'
  | 'rdana'
  | 'leads'
  | 'chiefs'
  | 'members';

interface RoleFilterOption {
  key: RoleFilterKey;
  label: string;
  description: string;
}

const ROLE_FILTER_OPTIONS: readonly RoleFilterOption[] = [
  {
    key: 'all',
    label: 'All Roles',
    description: 'Show entire ICS organizational chart',
  },
  {
    key: 'imt',
    label: 'IMT Branch',
    description: 'Incident Management Team & Section Chiefs',
  },
  {
    key: 'eoc',
    label: 'EOC Branch',
    description: 'EOC Manager, Coordinators & Clusters',
  },
  {
    key: 'rdana',
    label: 'RDANA Branch',
    description: 'Team Leader & Assessment Sectors',
  },
  {
    key: 'leads',
    label: 'Command & Leads',
    description: 'Responsible Officer, Leaders & Coordinators',
  },
  {
    key: 'chiefs',
    label: 'Chiefs & Clusters',
    description: 'Section Chiefs, Cluster Leads & Sector Leads',
  },
  {
    key: 'members',
    label: 'Staff & Members',
    description: 'Command Staff, Deputies, SAR & Agency Reps',
  },
];

function collectAllCards(chart: IcsChartData): IcsPersonCard[] {
  const all: IcsPersonCard[] = [
    chart.responsibleOfficer,
    chart.imt.leader,
    ...chart.imt.commandStaff,
    chart.eoc.manager,
    ...chart.eoc.sideStaff,
    chart.rdana.leader,
    ...chart.rdana.sideStaff,
  ];
  for (const sec of chart.imt.sections) {
    all.push(sec.lead, ...sec.members);
  }
  for (const coord of chart.eoc.coordinators) {
    all.push(coord.lead, ...coord.deputies, ...coord.teamMembers);
  }
  for (const cl of chart.eoc.clusters) {
    all.push(cl.lead, ...cl.members);
    if (cl.subColumns) {
      for (const sub of cl.subColumns) {
        all.push(...sub.members);
      }
    }
  }
  for (const sec of chart.rdana.sectors) {
    all.push(sec.lead, ...sec.members);
  }
  return all;
}

function collectRoleMatchedIds(
  chart: IcsChartData,
  roleFilter: RoleFilterKey
): Set<string> {
  const ids = new Set<string>();
  if (roleFilter === 'all') return ids;

  if (roleFilter === 'imt') {
    ids.add(chart.imt.leader.id);
    for (const s of chart.imt.commandStaff) ids.add(s.id);
    for (const sec of chart.imt.sections) {
      ids.add(sec.lead.id);
      for (const m of sec.members) ids.add(m.id);
    }
    return ids;
  }

  if (roleFilter === 'eoc') {
    ids.add(chart.eoc.manager.id);
    for (const s of chart.eoc.sideStaff) ids.add(s.id);
    for (const coord of chart.eoc.coordinators) {
      ids.add(coord.lead.id);
      for (const d of coord.deputies) ids.add(d.id);
      for (const m of coord.teamMembers) ids.add(m.id);
    }
    for (const cl of chart.eoc.clusters) {
      ids.add(cl.lead.id);
      for (const m of cl.members) ids.add(m.id);
      if (cl.subColumns) {
        for (const sub of cl.subColumns) {
          for (const m of sub.members) ids.add(m.id);
        }
      }
    }
    return ids;
  }

  if (roleFilter === 'rdana') {
    ids.add(chart.rdana.leader.id);
    for (const s of chart.rdana.sideStaff) ids.add(s.id);
    for (const sec of chart.rdana.sectors) {
      ids.add(sec.lead.id);
      for (const m of sec.members) ids.add(m.id);
    }
    return ids;
  }

  for (const card of collectAllCards(chart)) {
    if (card.isVacant) continue;
    if (
      roleFilter === 'leads' &&
      (card.tier === 'root' || card.tier === 'command' || card.tier === 'lead')
    ) {
      ids.add(card.id);
    } else if (roleFilter === 'chiefs' && card.tier === 'secondary') {
      ids.add(card.id);
    } else if (
      roleFilter === 'members' &&
      (card.tier === 'staff' || card.tier === 'member')
    ) {
      ids.add(card.id);
    }
  }
  return ids;
}

interface IcsWhiteboardProps {
  chart: IcsChartData;
  isEditMode: boolean;
  isDark: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onRequestAdd: (target: IcsAddTarget) => void;
  onRequestView: (card: IcsPersonCard, branchPath: string) => void;
  onRemoveCard: (cardId: string) => void;
}

const DEFAULT_ZOOM = 0.72;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 1.5;
const ZOOM_STEP = 0.1;

interface TreeBusItemProps {
  index: number;
  total: number;
  dashedBus?: boolean;
  lineColorClass: string;
  dashedColorClass?: string;
  stemHeightClass?: string;
  gapBeforeContentClass?: string;
  pxClass?: string;
  children: React.ReactNode;
}

/**
 * Self-aligning horizontal tree branch wrapper:
 * Draws exact left/right half-connectors between first and last sibling centers,
 * plus a vertical drop stem into the child node. Never overhangs regardless of column width.
 */
function TreeBusItem({
  index,
  total,
  dashedBus = false,
  lineColorClass,
  dashedColorClass = 'border-slate-400',
  stemHeightClass = 'h-6',
  gapBeforeContentClass = 'mb-4',
  pxClass = 'px-3',
  children,
}: TreeBusItemProps) {
  const showLeft = total > 1 && index > 0;
  const showRight = total > 1 && index < total - 1;

  return (
    <div className={`relative flex flex-col items-center ${pxClass}`}>
      {showLeft && (
        <div
          className={
            dashedBus
              ? `absolute top-0 left-0 right-1/2 border-t-2 border-dashed ${dashedColorClass}`
              : `absolute top-0 left-0 right-1/2 h-0.5 ${lineColorClass}`
          }
        />
      )}
      {showRight && (
        <div
          className={
            dashedBus
              ? `absolute top-0 left-1/2 right-0 border-t-2 border-dashed ${dashedColorClass}`
              : `absolute top-0 left-1/2 right-0 h-0.5 ${lineColorClass}`
          }
        />
      )}
      <div className={`w-0.5 ${stemHeightClass} ${lineColorClass} ${gapBeforeContentClass}`} />
      {children}
    </div>
  );
}

export function IcsWhiteboard({
  chart,
  isEditMode,
  isDark,
  isFullscreen = false,
  onToggleFullscreen,
  onRequestAdd,
  onRequestView,
  onRemoveCard,
}: IcsWhiteboardProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imtBranchRef = useRef<HTMLDivElement | null>(null);
  const eocBranchRef = useRef<HTMLDivElement | null>(null);
  const rdanaBranchRef = useRef<HTMLDivElement | null>(null);

  const filterDropdownRef = useRef<HTMLDivElement | null>(null);
  const toolsDropdownRef = useRef<HTMLDivElement | null>(null);
  const hasInitialCenteredRef = useRef(false);

  const [scale, setScale] = useState(DEFAULT_ZOOM);
  const [canvasSize, setCanvasSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [roleFilter, setRoleFilter] = useState<RoleFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef({
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  const [menuState, setMenuState] = useState<ActiveCardMenuState | null>(null);

  // Close toolbar dropdowns on outside click or Escape
  useEffect(() => {
    if (!isFilterOpen && !isToolsOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        isFilterOpen &&
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(target)
      ) {
        setIsFilterOpen(false);
      }
      if (
        isToolsOpen &&
        toolsDropdownRef.current &&
        !toolsDropdownRef.current.contains(target)
      ) {
        setIsToolsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFilterOpen(false);
        setIsToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFilterOpen, isToolsOpen]);

  const matchedCardIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const roleIds = collectRoleMatchedIds(chart, roleFilter);

    if (!q) return roleIds;

    const ids = new Set<string>();
    for (const card of collectAllCards(chart)) {
      if (card.isVacant) continue;
      if (roleFilter !== 'all' && !roleIds.has(card.id)) continue;
      if (
        card.name.toLowerCase().includes(q) ||
        (card.roleTitle && card.roleTitle.toLowerCase().includes(q)) ||
        (card.subtitle && card.subtitle.toLowerCase().includes(q))
      ) {
        ids.add(card.id);
      }
    }
    return ids;
  }, [chart, roleFilter, searchQuery]);

  const scrollElementIntoViewportCenter = useCallback((el: HTMLElement | null) => {
    const vp = viewportRef.current;
    if (!vp || !el) return;
    const vpRect = vp.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetLeft =
      vp.scrollLeft + (elRect.left - vpRect.left) - (vp.clientWidth - elRect.width) / 2;
    const targetTop =
      vp.scrollTop + (elRect.top - vpRect.top) - Math.min(120, vp.clientHeight * 0.18);
    vp.scrollTo({
      left: Math.max(0, targetLeft),
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, []);

  // Track unscaled canvas bounding size so the outer wrapper matches scaled width/height accurately
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    const updateSize = () => {
      const nextW = Math.max(cv.offsetWidth, cv.scrollWidth);
      const nextH = Math.max(cv.offsetHeight, cv.scrollHeight);
      setCanvasSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(cv);
      return () => observer.disconnect();
    }
    return undefined;
  }, [chart, isEditMode]);

  const handleFitView = useCallback(() => {
    const vp = viewportRef.current;
    const cv = canvasRef.current;
    if (!vp || !cv) {
      setScale(DEFAULT_ZOOM);
      return;
    }

    const naturalWidth = Math.max(cv.offsetWidth, cv.scrollWidth) || 2400;
    const naturalHeight = Math.max(cv.offsetHeight, cv.scrollHeight) || 1500;
    const availableW = Math.max(320, vp.clientWidth - 64);
    const availableH = Math.max(280, vp.clientHeight - 48);

    const scaleX = availableW / naturalWidth;
    const scaleY = availableH / naturalHeight;
    const computed = Math.min(
      1,
      Math.max(MIN_ZOOM, Number(Math.min(scaleX, scaleY).toFixed(2)))
    );
    const nextScale = Number.isFinite(computed) ? computed : DEFAULT_ZOOM;

    setScale(nextScale);

    // Reposition directly onto the actual visual content center after layout commits
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const currentVp = viewportRef.current;
        const currentCv = canvasRef.current;
        if (!currentVp || !currentCv) return;
        const vpRect = currentVp.getBoundingClientRect();
        const cvRect = currentCv.getBoundingClientRect();
        const targetLeft =
          currentVp.scrollLeft +
          (cvRect.left - vpRect.left) +
          (cvRect.width - currentVp.clientWidth) / 2;
        const targetTop =
          currentVp.scrollTop +
          (cvRect.top - vpRect.top) +
          (cvRect.height - currentVp.clientHeight) / 2;
        currentVp.scrollTo({
          top: Math.max(0, targetTop),
          left: Math.max(0, targetLeft),
          behavior: 'smooth',
        });
      });
    });
  }, []);

  const handleSelectRoleFilter = useCallback(
    (nextFilter: RoleFilterKey) => {
      setRoleFilter(nextFilter);
      setIsFilterOpen(false);

      if (nextFilter === 'all') {
        handleFitView();
        return;
      }

      if (nextFilter === 'imt' || nextFilter === 'eoc' || nextFilter === 'rdana') {
        const targetRef =
          nextFilter === 'imt'
            ? imtBranchRef.current
            : nextFilter === 'eoc'
            ? eocBranchRef.current
            : rdanaBranchRef.current;
        scrollElementIntoViewportCenter(targetRef);
        return;
      }

      const roleIds = collectRoleMatchedIds(chart, nextFilter);
      const firstId = roleIds.values().next().value as string | undefined;
      if (firstId && viewportRef.current) {
        const el = viewportRef.current.querySelector<HTMLElement>(
          `[data-ics-card-id="${firstId}"]`
        );
        scrollElementIntoViewportCenter(el);
      }
    },
    [chart, handleFitView, scrollElementIntoViewportCenter]
  );

  const handleJumpToFirstMatch = useCallback(() => {
    const firstId = matchedCardIds.values().next().value as string | undefined;
    if (!firstId || !viewportRef.current) return;
    const el = viewportRef.current.querySelector<HTMLElement>(
      `[data-ics-card-id="${firstId}"]`
    );
    scrollElementIntoViewportCenter(el);
  }, [matchedCardIds, scrollElementIntoViewportCenter]);

  const lineClass = isDark ? 'bg-slate-700' : 'bg-[#c3c6d6]';
  const strongLineClass = isDark ? 'bg-slate-500' : 'bg-[#737685]';
  const dashedLineClass = isDark ? 'border-slate-500' : 'border-[#737685]';

  const handleZoomIn = useCallback(() => {
    setScale((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  }, []);

  // Center horizontal scroll onto the actual content once canvas dimensions are measured
  useEffect(() => {
    if (hasInitialCenteredRef.current || canvasSize.width === 0) return;
    hasInitialCenteredRef.current = true;
    requestAnimationFrame(() => {
      const currentVp = viewportRef.current;
      const currentCv = canvasRef.current;
      if (!currentVp || !currentCv) return;
      const vpRect = currentVp.getBoundingClientRect();
      const cvRect = currentCv.getBoundingClientRect();
      const targetLeft =
        currentVp.scrollLeft +
        (cvRect.left - vpRect.left) +
        (cvRect.width - currentVp.clientWidth) / 2;
      currentVp.scrollLeft = Math.max(0, targetLeft);
    });
  }, [canvasSize.width]);

  // Ctrl/Meta + mouse wheel zoom inside viewport
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.06 : -0.06;
      setScale((prev) =>
        Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))))
      );
    };
    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest(
        'button, a, input, select, textarea, [data-no-pan="true"]'
      )
    ) {
      return;
    }
    const vp = viewportRef.current;
    if (!vp) return;

    setIsPanning(true);
    panOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: vp.scrollLeft,
      scrollTop: vp.scrollTop,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning || !viewportRef.current) return;
    e.preventDefault();
    const walkX = (e.clientX - panOriginRef.current.startX) * 1.15;
    const walkY = (e.clientY - panOriginRef.current.startY) * 1.15;
    viewportRef.current.scrollLeft = panOriginRef.current.scrollLeft - walkX;
    viewportRef.current.scrollTop = panOriginRef.current.scrollTop - walkY;
  };

  const stopPanning = () => {
    if (isPanning) setIsPanning(false);
  };

  const handleOpenCardMenu = useCallback(
    (
      e: React.MouseEvent<HTMLButtonElement>,
      card: IcsPersonCard,
      branchPath: string
    ) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setMenuState((prev) => {
        if (prev?.card.id === card.id) return null;
        const menuW = 148;
        const menuH = 88;
        const spaceBelow = window.innerHeight - rect.bottom;
        const top =
          spaceBelow < menuH + 12
            ? Math.max(8, rect.top - menuH - 6)
            : rect.bottom + 6;
        const left = Math.max(
          8,
          Math.min(window.innerWidth - menuW - 8, rect.right - menuW)
        );
        return { card, branchPath, top, left };
      });
    },
    []
  );

  const activeRoleOption =
    ROLE_FILTER_OPTIONS.find((o) => o.key === roleFilter) ??
    ROLE_FILTER_OPTIONS[0];

  // Adaptive stem below IM Team Leader so side Command Staff cards never collide with Section Chiefs
  const imtSideCount = chart.imt.commandStaff.length + (isEditMode ? 1 : 0);
  const imtHasVacantStaff =
    isEditMode && chart.imt.commandStaff.some((s) => s.isVacant);
  const imtLeaderDropPx = Math.max(
    36,
    Math.max(1, imtSideCount - 1) * (imtHasVacantStaff ? 78 : 58) +
      (imtHasVacantStaff ? 36 : 20)
  );

  return (
    <IcsHighlightedCardsContext.Provider value={matchedCardIds}>
      <div
        className={`relative flex-1 min-h-0 overflow-hidden shadow-xs select-none flex flex-col ${
          isFullscreen
            ? 'rounded-none border-0'
            : 'rounded-2xl border'
        } ${
          isDark
            ? 'border-[#1E293B] bg-[#0B1220]'
            : 'border-[#e2e8f0] bg-[#f8fafc]'
        }`}
      >
        {/* Top ICS Structure Toolbar */}
        <div
          data-no-pan="true"
          className={`shrink-0 border-b px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 z-20 backdrop-blur-sm ${
            isDark
              ? 'bg-[#0F172A]/95 border-[#1E293B] text-slate-100'
              : 'bg-white/95 border-[#e2e8f0] text-[#191b23]'
          }`}
        >
          {/* Left Group: Role Filter Dropdown + Search Bar beside each other */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0 flex-wrap sm:flex-nowrap">
            {/* Role Filter Dropdown */}
            <div ref={filterDropdownRef} className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isFilterOpen}
                onClick={() => {
                  setIsToolsOpen(false);
                  setIsFilterOpen((prev) => !prev);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                  roleFilter !== 'all'
                    ? isDark
                      ? 'bg-[#004AC6]/25 border-[#004AC6]/60 text-sky-300'
                      : 'bg-[#dbe1ff] border-[#b4c5ff] text-[#003594]'
                    : isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23] hover:bg-[#f3f3fd]'
                }`}
              >
                <Filter className="w-3.5 h-3.5 shrink-0" />
                <span>{activeRoleOption.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isFilterOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isFilterOpen && (
                <div
                  role="listbox"
                  aria-label="Filter ICS roles"
                  className={`absolute left-0 top-full mt-2 w-72 rounded-2xl border shadow-2xl p-2 flex flex-col gap-1 z-40 ${
                    isDark
                      ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                      : 'bg-white border-[#e2e8f0] text-[#191b23]'
                  }`}
                >
                  {ROLE_FILTER_OPTIONS.map((opt) => {
                    const selected = roleFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleSelectRoleFilter(opt.key)}
                        className={`w-full rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          selected
                            ? isDark
                              ? 'bg-[#004AC6]/20 text-sky-300'
                              : 'bg-[#f3f6ff] text-[#003594]'
                            : isDark
                            ? 'hover:bg-slate-800/80 text-slate-200'
                            : 'hover:bg-[#f8fafc] text-[#191b23]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold leading-tight">
                            {opt.label}
                          </div>
                          <div
                            className={`text-[11px] leading-snug mt-0.5 truncate ${
                              isDark ? 'text-slate-400' : 'text-[#434654]'
                            }`}
                          >
                            {opt.description}
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Search Bar beside Filter Dropdown */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search
                className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isDark ? 'text-slate-400' : 'text-[#434654]'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleJumpToFirstMatch();
                  }
                }}
                placeholder="Find officer or role..."
                aria-label="Search ICS personnel or role"
                className={`w-full pl-8 pr-20 py-1.5 rounded-full border text-xs transition-all focus:outline-none focus:ring-2 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6] focus:ring-[#004AC6]/25'
                    : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23] placeholder:text-[#434654]/70 focus:bg-white focus:border-[#004ac6] focus:ring-[#dbe1ff]'
                }`}
              />
              {(searchQuery.trim() || roleFilter !== 'all') && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {matchedCardIds.size > 0 && (
                    <button
                      type="button"
                      onClick={handleJumpToFirstMatch}
                      title="Jump to highlighted card"
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                          : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                      }`}
                    >
                      {matchedCardIds.size}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setRoleFilter('all');
                    }}
                    aria-label="Clear search and filter"
                    className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Grid, Zoom, Fit View & Full Screen Dropdown */}
          <div ref={toolsDropdownRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isToolsOpen}
              onClick={() => {
                setIsFilterOpen(false);
                setIsToolsOpen((prev) => !prev);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                isToolsOpen || isFullscreen
                  ? isDark
                    ? 'bg-[#004AC6]/25 border-[#004AC6]/60 text-sky-300'
                    : 'bg-[#dbe1ff] border-[#b4c5ff] text-[#003594]'
                  : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'bg-[#f8fafc] border-[#e2e8f0] text-[#191b23] hover:bg-[#f3f3fd]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>View · {Math.round(scale * 100)}%</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  isToolsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isToolsOpen && (
              <div
                role="menu"
                aria-label="Whiteboard view controls"
                className={`absolute right-0 top-full mt-2 w-64 rounded-2xl border shadow-2xl p-2.5 flex flex-col gap-2 z-40 ${
                  isDark
                    ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                    : 'bg-white border-[#e2e8f0] text-[#191b23]'
                }`}
              >
                {/* Full Screen Option */}
                {onToggleFullscreen && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsToolsOpen(false);
                      onToggleFullscreen();
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      isFullscreen
                        ? isDark
                          ? 'bg-[#004AC6]/20 text-sky-300'
                          : 'bg-[#dbe1ff] text-[#003594]'
                        : isDark
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-[#f3f3fd] text-[#191b23]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isFullscreen ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                      </span>
                    </span>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        isDark
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-[#f8fafc] text-[#434654]'
                      }`}
                    >
                      {isFullscreen ? 'ESC' : 'Expand'}
                    </span>
                  </button>
                )}

                {/* Grid Toggle */}
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={showGrid}
                  onClick={() => setShowGrid((prev) => !prev)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-slate-800 text-slate-200'
                      : 'hover:bg-[#f3f3fd] text-[#191b23]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Grid2x2 className="w-3.5 h-3.5" />
                    <span>Blueprint Grid</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      showGrid
                        ? isDark
                          ? 'bg-[#004AC6]/30 text-sky-300'
                          : 'bg-[#dbe1ff] text-[#003594]'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {showGrid ? 'On' : 'Off'}
                  </span>
                </button>

                {/* Divider */}
                <div
                  className={`h-px ${
                    isDark ? 'bg-[#1E293B]' : 'bg-[#e2e8f0]'
                  }`}
                />

                {/* Zoom Row */}
                <div className="flex items-center justify-between px-2 py-1">
                  <span
                    className={`text-xs font-semibold ${
                      isDark ? 'text-slate-300' : 'text-[#434654]'
                    }`}
                  >
                    Zoom
                  </span>
                  <div
                    className={`inline-flex items-center gap-1 rounded-full border px-1 py-0.5 ${
                      isDark
                        ? 'bg-slate-900 border-[#1E293B]'
                        : 'bg-[#f8fafc] border-[#e2e8f0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      title="Zoom Out"
                      aria-label="Zoom Out"
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-sky-300'
                          : 'text-[#434654] hover:bg-[#e7eeff] hover:text-[#003594]'
                      }`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1.5 text-xs font-semibold min-w-[44px] text-center">
                      {Math.round(scale * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      title="Zoom In"
                      aria-label="Zoom In"
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-sky-300'
                          : 'text-[#434654] hover:bg-[#e7eeff] hover:text-[#003594]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Fit View Button */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    handleFitView();
                    setIsToolsOpen(false);
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#004AC6]/20 text-sky-300 hover:bg-[#004AC6]/35'
                      : 'bg-[#e7eeff] text-[#003594] hover:bg-[#dbe1ff]'
                  }`}
                >
                  <Scan className="w-3.5 h-3.5" />
                  <span>Fit View</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable & Pannable Whiteboard Viewport */}
        <div
          ref={viewportRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopPanning}
          onMouseLeave={stopPanning}
          style={
            showGrid
              ? {
                  backgroundImage: isDark
                    ? 'radial-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px), linear-gradient(to right, rgba(30, 41, 59, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 41, 59, 0.45) 1px, transparent 1px)'
                    : 'radial-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(to right, rgba(226, 232, 240, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(226, 232, 240, 0.5) 1px, transparent 1px)',
                  backgroundSize: '24px 24px, 96px 96px, 96px 96px',
                }
              : undefined
          }
          className={`flex-1 min-h-[560px] w-full overflow-auto p-6 sm:p-10 ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
        {/* Outer flex container keeps scaled chart centered when smaller than viewport while preserving full scroll bounds when larger */}
        <div className="w-fit min-w-full min-h-full flex items-center justify-center">
          {/* Exact Scaled Wrapper with overflow-hidden so unscaled transform ghost never inflates scrollWidth/scrollHeight */}
          <div
            style={{
              width:
                canvasSize.width > 0
                  ? `${Math.ceil(canvasSize.width * scale)}px`
                  : undefined,
              height:
                canvasSize.height > 0
                  ? `${Math.ceil(canvasSize.height * scale)}px`
                  : undefined,
              position: 'relative',
              overflow: canvasSize.width > 0 ? 'hidden' : 'visible',
              flexShrink: 0,
            }}
          >
            <div
              ref={canvasRef}
              style={{
                position: canvasSize.width > 0 ? 'absolute' : 'relative',
                top: 0,
                left: 0,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="inline-block min-w-max pt-8 pb-16 px-14"
            >
            {/* ============================================================= */}
            {/* TOP ROOT: Responsible Officer                                 */}
            {/* ============================================================= */}
            <div className="flex flex-col items-center">
              <IcsNodeCard
                card={chart.responsibleOfficer}
                branchPath="Command · Responsible Officer"
                isEditMode={isEditMode}
                isDark={isDark}
                isMenuOpen={menuState?.card.id === chart.responsibleOfficer.id}
                onOpenMenu={handleOpenCardMenu}
                onViewCard={onRequestView}
                onAssignVacant={() =>
                  onRequestAdd({
                    kind: 'assign-slot',
                    cardId: chart.responsibleOfficer.id,
                    branchPath: 'Command · Responsible Officer',
                    defaultRoleHint: 'Responsible Officer',
                    defaultTier: 'root',
                  })
                }
              />
              <div className={`w-0.5 h-8 ${lineClass}`} />
            </div>

            {/* ============================================================= */}
            {/* MAIN 3-BRANCH DASHED COMMAND BUS: IMT | EOC | RDANA           */}
            {/* ============================================================= */}
            <div className="flex items-start justify-center">
              {/* ----------------------------------------------------------- */}
              {/* BRANCH 1: IMT (LEFT)                                        */}
              {/* ----------------------------------------------------------- */}
              <TreeBusItem
                index={0}
                total={3}
                dashedBus
                lineColorClass={strongLineClass}
                dashedColorClass={dashedLineClass}
                gapBeforeContentClass="mb-0"
                pxClass="px-6"
              >
                <div ref={imtBranchRef} className="flex flex-col items-center">
                  <IcsBranchPill
                    label="IMT"
                    isEditMode={isEditMode}
                    isDark={isDark}
                    addTitle="Add Section Chief under IMT"
                    onAdd={() =>
                      onRequestAdd({
                        kind: 'imt-sections',
                        branchPath: 'IMT · Section Chiefs',
                        defaultRoleHint: 'Section Chief',
                        defaultTier: 'secondary',
                      })
                    }
                  />
                  <div className={`w-0.5 h-7 ${lineClass}`} />

                  {/* IM Team Leader + Right-side Command Staff (PIO, Liaison, Safety) */}
                  <div className="relative flex items-center justify-center">
                    <IcsNodeCard
                      card={chart.imt.leader}
                      branchPath="IMT · Team Leader"
                      isEditMode={isEditMode}
                      isDark={isDark}
                      isMenuOpen={menuState?.card.id === chart.imt.leader.id}
                      onOpenMenu={handleOpenCardMenu}
                      onViewCard={onRequestView}
                      onAssignVacant={() =>
                        onRequestAdd({
                          kind: 'assign-slot',
                          cardId: chart.imt.leader.id,
                          branchPath: 'IMT · Team Leader',
                          defaultRoleHint: 'IM Team Leader',
                          defaultTier: 'command',
                        })
                      }
                    />

                    {(chart.imt.commandStaff.length > 0 || isEditMode) && (
                      <div className="absolute left-full top-1/2 -translate-y-1/2 flex items-center z-10">
                        <div className={`w-6 h-0.5 ${lineClass}`} />
                        <div
                          className={`flex flex-col gap-3 border-l-2 pl-3 py-1.5 ${
                            isDark ? 'border-slate-700' : 'border-[#c3c6d6]'
                          }`}
                        >
                          {chart.imt.commandStaff.map((staff) => (
                            <div key={staff.id} className="pt-2">
                              <IcsNodeCard
                                card={staff}
                                branchPath="IMT · Command Staff"
                                isEditMode={isEditMode}
                                isDark={isDark}
                                isMenuOpen={menuState?.card.id === staff.id}
                                onOpenMenu={handleOpenCardMenu}
                                onViewCard={onRequestView}
                                onAssignVacant={() =>
                                  onRequestAdd({
                                    kind: 'assign-slot',
                                    cardId: staff.id,
                                    branchPath: `IMT · Command Staff · ${
                                      staff.roleTitle || 'Staff'
                                    }`,
                                    defaultRoleHint:
                                      staff.roleTitle || 'Command Staff',
                                    defaultTier: staff.tier,
                                  })
                                }
                              />
                            </div>
                          ))}
                          {isEditMode && (
                            <div className="pt-1">
                              <BranchAddTrigger
                                label="Staff"
                                title="Add Command Staff to IMT"
                                isDark={isDark}
                                onClick={() =>
                                  onRequestAdd({
                                    kind: 'imt-command-staff',
                                    branchPath: 'IMT · Command Staff',
                                    defaultRoleHint: 'Command Staff',
                                    defaultTier: 'staff',
                                  })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Vertical connector down to IMT Section Chiefs */}
                  {(chart.imt.sections.length > 0 || isEditMode) && (
                    <>
                      <div
                        className={`w-0.5 ${lineClass}`}
                        style={{ height: `${imtLeaderDropPx}px` }}
                      />
                      <div className="flex items-start justify-center">
                        {chart.imt.sections.map((sec, idx) => (
                          <TreeBusItem
                            key={sec.id}
                            index={idx}
                            total={chart.imt.sections.length}
                            lineColorClass={lineClass}
                            pxClass="px-2"
                          >
                            <div className="flex flex-col items-center">
                              <IcsNodeCard
                                card={sec.lead}
                                branchPath={`IMT · ${sec.lead.roleTitle || 'Section'}`}
                                isEditMode={isEditMode}
                                isDark={isDark}
                                isMenuOpen={menuState?.card.id === sec.lead.id}
                                onOpenMenu={handleOpenCardMenu}
                                onViewCard={onRequestView}
                                onAssignVacant={() =>
                                  onRequestAdd({
                                    kind: 'assign-slot',
                                    cardId: sec.lead.id,
                                    branchPath: 'IMT · Section Chief',
                                    defaultRoleHint:
                                      sec.lead.roleTitle || 'Section Chief',
                                    defaultTier: 'secondary',
                                  })
                                }
                              />
                              {sec.members.map((m) => (
                                <React.Fragment key={m.id}>
                                  <div className={`w-0.5 h-5 ${lineClass}`} />
                                  <div className="mt-2">
                                    <IcsNodeCard
                                      card={m}
                                      branchPath={`IMT · ${
                                        sec.lead.roleTitle || 'Section'
                                      }`}
                                      isEditMode={isEditMode}
                                      isDark={isDark}
                                      isMenuOpen={menuState?.card.id === m.id}
                                      onOpenMenu={handleOpenCardMenu}
                                      onViewCard={onRequestView}
                                      onAssignVacant={() =>
                                        onRequestAdd({
                                          kind: 'assign-slot',
                                          cardId: m.id,
                                          branchPath: `IMT · ${
                                            sec.lead.roleTitle || 'Section'
                                          }`,
                                          defaultRoleHint:
                                            m.roleTitle || 'Section Officer',
                                          defaultTier: m.tier,
                                        })
                                      }
                                    />
                                  </div>
                                </React.Fragment>
                              ))}
                              {isEditMode && (
                                <>
                                  <div className={`w-0.5 h-4 ${lineClass}`} />
                                  <BranchAddTrigger
                                    title={`Add member under ${
                                      sec.lead.roleTitle || sec.lead.name
                                    }`}
                                    isDark={isDark}
                                    onClick={() =>
                                      onRequestAdd({
                                        kind: 'imt-section-members',
                                        sectionId: sec.id,
                                        branchPath: `IMT · ${
                                          sec.lead.roleTitle || 'Section'
                                        }`,
                                        defaultRoleHint: 'Section Officer',
                                        defaultTier: 'member',
                                      })
                                    }
                                  />
                                </>
                              )}
                            </div>
                          </TreeBusItem>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </TreeBusItem>

              {/* ----------------------------------------------------------- */}
              {/* BRANCH 2: EOC (CENTER)                                      */}
              {/* ----------------------------------------------------------- */}
              <TreeBusItem
                index={1}
                total={3}
                dashedBus
                lineColorClass={strongLineClass}
                dashedColorClass={dashedLineClass}
                gapBeforeContentClass="mb-0"
                pxClass="px-6"
              >
                <div ref={eocBranchRef} className="flex flex-col items-center">
                  <IcsBranchPill
                    label="EOC"
                    isEditMode={isEditMode}
                    isDark={isDark}
                    addTitle="Add Coordinator column under EOC"
                    onAdd={() =>
                      onRequestAdd({
                        kind: 'eoc-coordinators',
                        branchPath: 'EOC · Coordinators',
                        defaultRoleHint: 'Coordinator',
                        defaultTier: 'lead',
                      })
                    }
                  />
                  <div className={`w-0.5 h-7 ${lineClass}`} />

                  {/* EOC Manager + Side Staff (PIO) */}
                  <div className="relative flex items-center justify-center">
                    <IcsNodeCard
                      card={chart.eoc.manager}
                      branchPath="EOC · EOC Manager"
                      isEditMode={isEditMode}
                      isDark={isDark}
                      isMenuOpen={menuState?.card.id === chart.eoc.manager.id}
                      onOpenMenu={handleOpenCardMenu}
                      onViewCard={onRequestView}
                      onAssignVacant={() =>
                        onRequestAdd({
                          kind: 'assign-slot',
                          cardId: chart.eoc.manager.id,
                          branchPath: 'EOC · EOC Manager',
                          defaultRoleHint: 'EOC Manager',
                          defaultTier: 'command',
                        })
                      }
                    />

                    {(chart.eoc.sideStaff.length > 0 || isEditMode) && (
                      <div className="flex items-center">
                        <div className={`w-6 h-0.5 ${lineClass}`} />
                        <div className="flex items-center gap-3">
                          {chart.eoc.sideStaff.map((staff) => (
                            <IcsNodeCard
                              key={staff.id}
                              card={staff}
                              branchPath="EOC · Manager Staff"
                              isEditMode={isEditMode}
                              isDark={isDark}
                              isMenuOpen={menuState?.card.id === staff.id}
                              onOpenMenu={handleOpenCardMenu}
                              onViewCard={onRequestView}
                              onAssignVacant={() =>
                                onRequestAdd({
                                  kind: 'assign-slot',
                                  cardId: staff.id,
                                  branchPath: `EOC · Manager Staff · ${
                                    staff.roleTitle || 'Staff'
                                  }`,
                                  defaultRoleHint:
                                    staff.roleTitle || 'PIO / Staff',
                                  defaultTier: staff.tier,
                                })
                              }
                            />
                          ))}
                          {isEditMode && (
                            <BranchAddTrigger
                              title="Add Side Staff to EOC Manager"
                              isDark={isDark}
                              onClick={() =>
                                onRequestAdd({
                                  kind: 'eoc-side-staff',
                                  branchPath: 'EOC · Manager Staff',
                                  defaultRoleHint: 'PIO / Staff',
                                  defaultTier: 'staff',
                                })
                              }
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Connector down to Coordinators Row */}
                  {chart.eoc.coordinators.length > 0 && (
                    <>
                      <div className={`w-0.5 h-8 ${lineClass}`} />
                      <div className="flex items-start justify-center">
                        {chart.eoc.coordinators.map((coord, idx) => (
                          <TreeBusItem
                            key={coord.id}
                            index={idx}
                            total={chart.eoc.coordinators.length}
                            lineColorClass={lineClass}
                            pxClass="px-3"
                          >
                            <div className="flex flex-col items-center">
                              <IcsNodeCard
                                card={coord.lead}
                                branchPath={`EOC · ${
                                  coord.lead.roleTitle || 'Coordinator'
                                }`}
                                isEditMode={isEditMode}
                                isDark={isDark}
                                isMenuOpen={
                                  menuState?.card.id === coord.lead.id
                                }
                                onOpenMenu={handleOpenCardMenu}
                                onViewCard={onRequestView}
                                onAssignVacant={() =>
                                  onRequestAdd({
                                    kind: 'assign-slot',
                                    cardId: coord.lead.id,
                                    branchPath: 'EOC · Coordinator',
                                    defaultRoleHint:
                                      coord.lead.roleTitle || 'Coordinator',
                                    defaultTier: 'lead',
                                  })
                                }
                              />

                              {/* Deputies / Direct Staff */}
                              {coord.deputies.map((dep) => (
                                <React.Fragment key={dep.id}>
                                  <div className={`w-0.5 h-6 ${lineClass}`} />
                                  <div className="mt-3">
                                    <IcsNodeCard
                                      card={dep}
                                      branchPath={`EOC · ${
                                        coord.lead.roleTitle || 'Coordinator'
                                      }`}
                                      isEditMode={isEditMode}
                                      isDark={isDark}
                                      isMenuOpen={menuState?.card.id === dep.id}
                                      onOpenMenu={handleOpenCardMenu}
                                      onViewCard={onRequestView}
                                      onAssignVacant={() =>
                                        onRequestAdd({
                                          kind: 'assign-slot',
                                          cardId: dep.id,
                                          branchPath: `EOC · ${
                                            coord.lead.roleTitle ||
                                            'Coordinator'
                                          }`,
                                          defaultRoleHint:
                                            dep.roleTitle || 'Asst Coordinator',
                                          defaultTier: dep.tier,
                                        })
                                      }
                                    />
                                  </div>
                                </React.Fragment>
                              ))}

                              {isEditMode && (
                                <>
                                  <div className={`w-0.5 h-4 ${lineClass}`} />
                                  <BranchAddTrigger
                                    title={`Add Assistant / Staff under ${
                                      coord.lead.roleTitle || coord.lead.name
                                    }`}
                                    isDark={isDark}
                                    onClick={() =>
                                      onRequestAdd({
                                        kind: 'eoc-coordinator-deputies',
                                        coordinatorId: coord.id,
                                        branchPath: `EOC · ${
                                          coord.lead.roleTitle || 'Coordinator'
                                        }`,
                                        defaultRoleHint: 'Asst Coordinator',
                                        defaultTier: 'secondary',
                                      })
                                    }
                                  />
                                </>
                              )}

                              {/* Optional Team Sub-branch (e.g. Planning Team) */}
                              {(coord.teamPillLabel ||
                                coord.teamMembers.length > 0) && (
                                <>
                                  <div className={`w-0.5 h-5 ${lineClass}`} />
                                  <IcsBranchPill
                                    label={coord.teamPillLabel || 'Team'}
                                    variant="outline"
                                    isEditMode={isEditMode}
                                    isDark={isDark}
                                    addTitle={`Add member to ${
                                      coord.teamPillLabel || 'Team'
                                    }`}
                                    onAdd={() =>
                                      onRequestAdd({
                                        kind: 'eoc-coordinator-team',
                                        coordinatorId: coord.id,
                                        branchPath: `EOC · ${
                                          coord.teamPillLabel || 'Team'
                                        }`,
                                        defaultRoleHint: '',
                                        defaultTier: 'member',
                                      })
                                    }
                                  />
                                  {coord.teamMembers.map((tm) => (
                                    <React.Fragment key={tm.id}>
                                      <div className={`w-0.5 h-4 ${lineClass}`} />
                                      <div className="mt-3">
                                        <IcsNodeCard
                                          card={tm}
                                          branchPath={`EOC · ${
                                            coord.teamPillLabel || 'Team'
                                          }`}
                                          isEditMode={isEditMode}
                                          isDark={isDark}
                                          isMenuOpen={
                                            menuState?.card.id === tm.id
                                          }
                                          onOpenMenu={handleOpenCardMenu}
                                          onViewCard={onRequestView}
                                          onAssignVacant={() =>
                                            onRequestAdd({
                                              kind: 'assign-slot',
                                              cardId: tm.id,
                                              branchPath: `EOC · ${
                                                coord.teamPillLabel || 'Team'
                                              }`,
                                              defaultRoleHint:
                                                tm.roleTitle || '',
                                              defaultTier: tm.tier,
                                            })
                                          }
                                        />
                                      </div>
                                    </React.Fragment>
                                  ))}
                                </>
                              )}

                              {coord.linksToClusters && (
                                <div className={`w-0.5 h-10 ${lineClass}`} />
                              )}
                            </div>
                          </TreeBusItem>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Operational Clusters Row under EOC */}
                  <div className="flex flex-col items-center mt-3">
                    {isEditMode && (
                      <div className="mb-3">
                        <BranchAddTrigger
                          label="Add Cluster"
                          title="Add Operational Cluster to EOC"
                          isDark={isDark}
                          onClick={() =>
                            onRequestAdd({
                              kind: 'eoc-clusters',
                              branchPath: 'EOC · Operational Clusters',
                              defaultRoleHint: 'CLUSTER LEAD',
                              defaultTier: 'lead',
                            })
                          }
                        />
                      </div>
                    )}

                    {chart.eoc.clusters.length > 0 && (
                      <div className="flex items-start justify-center">
                        {chart.eoc.clusters.map((cluster, cIdx) => {
                          const hasSubCols =
                            cluster.subColumns && cluster.subColumns.length > 0;
                          const clusterName =
                            cluster.lead.roleTitle || 'Cluster';

                          return (
                            <TreeBusItem
                              key={cluster.id}
                              index={cIdx}
                              total={chart.eoc.clusters.length}
                              lineColorClass={lineClass}
                              pxClass="px-2"
                            >
                              <div className="flex flex-col items-center">
                                <IcsNodeCard
                                  card={cluster.lead}
                                  branchPath={`EOC · ${clusterName}`}
                                  isEditMode={isEditMode}
                                  isDark={isDark}
                                  isMenuOpen={
                                    menuState?.card.id === cluster.lead.id
                                  }
                                  onOpenMenu={handleOpenCardMenu}
                                  onViewCard={onRequestView}
                                  onAssignVacant={() =>
                                    onRequestAdd({
                                      kind: 'assign-slot',
                                      cardId: cluster.lead.id,
                                      branchPath: `EOC · ${clusterName}`,
                                      defaultRoleHint: clusterName,
                                      defaultTier: cluster.lead.tier,
                                    })
                                  }
                                />

                                {/* Multi-Subcolumn Cluster (e.g. SRR Cluster -> Mobile Assets, SAR Team 1/2/3) */}
                                {hasSubCols ? (
                                  <>
                                    <div className={`w-0.5 h-6 ${lineClass}`} />
                                    {isEditMode && (
                                      <div className="mb-2">
                                        <BranchAddTrigger
                                          label="Add Team"
                                          title={`Add Team Column under ${clusterName}`}
                                          isDark={isDark}
                                          onClick={() =>
                                            onRequestAdd({
                                              kind: 'eoc-cluster-subcolumns',
                                              clusterId: cluster.id,
                                              branchPath: `EOC · ${clusterName}`,
                                              defaultRoleHint: 'SAR Team',
                                              defaultTier: 'member',
                                            })
                                          }
                                        />
                                      </div>
                                    )}
                                    <div className="flex items-start justify-center">
                                      {cluster.subColumns!.map(
                                        (sub, subIdx) => {
                                          const isVacantTeam =
                                            Boolean(sub.pillLabel) &&
                                            sub.members.length === 0;
                                          return (
                                            <TreeBusItem
                                              key={sub.id}
                                              index={subIdx}
                                              total={cluster.subColumns!.length}
                                              lineColorClass={lineClass}
                                              stemHeightClass="h-4"
                                              gapBeforeContentClass="mb-2"
                                              pxClass="px-1.5"
                                            >
                                              {isVacantTeam ? (
                                                <div
                                                  data-no-pan="true"
                                                  className={`rounded-2xl border-2 border-dashed px-3.5 py-4 w-32 text-center ${
                                                    isDark
                                                      ? 'bg-[#0F172A]/60 border-slate-700'
                                                      : 'bg-white/60 border-[#c3c6d6]'
                                                  }`}
                                                >
                                                  <div
                                                    className={`text-xs font-medium ${
                                                      isDark
                                                        ? 'text-slate-300'
                                                        : 'text-[#434654]'
                                                    }`}
                                                  >
                                                    {sub.pillLabel}
                                                  </div>
                                                  <div
                                                    className={`text-[11px] mt-1 ${
                                                      isDark
                                                        ? 'text-slate-500'
                                                        : 'text-[#737685]'
                                                    }`}
                                                  >
                                                    Vacant
                                                  </div>
                                                  {isEditMode && (
                                                    <div className="mt-2 flex justify-center">
                                                      <BranchAddTrigger
                                                        label="Add"
                                                        title={`Add responder to ${sub.pillLabel}`}
                                                        isDark={isDark}
                                                        onClick={() =>
                                                          onRequestAdd({
                                                            kind: 'eoc-subcolumn-members',
                                                            clusterId:
                                                              cluster.id,
                                                            subColumnId: sub.id,
                                                            branchPath: `EOC · ${clusterName} · ${sub.pillLabel}`,
                                                            defaultRoleHint: '',
                                                            defaultTier:
                                                              'member',
                                                          })
                                                        }
                                                      />
                                                    </div>
                                                  )}
                                                </div>
                                              ) : (
                                                <div className="flex flex-col items-center">
                                                  {sub.pillLabel && (
                                                    <IcsBranchPill
                                                      label={sub.pillLabel}
                                                      variant="outline"
                                                      isEditMode={isEditMode}
                                                      isDark={isDark}
                                                      addTitle={`Add member to ${sub.pillLabel}`}
                                                      onAdd={() =>
                                                        onRequestAdd({
                                                          kind: 'eoc-subcolumn-members',
                                                          clusterId: cluster.id,
                                                          subColumnId: sub.id,
                                                          branchPath: `EOC · ${clusterName} · ${sub.pillLabel}`,
                                                          defaultRoleHint: '',
                                                          defaultTier: 'member',
                                                        })
                                                      }
                                                    />
                                                  )}
                                                  {sub.members.map(
                                                    (m, mIdx) => (
                                                      <React.Fragment
                                                        key={m.id}
                                                      >
                                                        {(sub.pillLabel ||
                                                          mIdx > 0) && (
                                                          <div
                                                            className={`w-0.5 h-4 ${lineClass}`}
                                                          />
                                                        )}
                                                        <div className="mt-3">
                                                          <IcsNodeCard
                                                            card={m}
                                                            branchPath={`EOC · ${clusterName} · ${sub.label}`}
                                                            isEditMode={
                                                              isEditMode
                                                            }
                                                            isDark={isDark}
                                                            isMenuOpen={
                                                              menuState?.card
                                                                .id === m.id
                                                            }
                                                            onOpenMenu={
                                                              handleOpenCardMenu
                                                            }
                                                            onViewCard={
                                                              onRequestView
                                                            }
                                                            onAssignVacant={() =>
                                                              onRequestAdd({
                                                                kind: 'assign-slot',
                                                                cardId: m.id,
                                                                branchPath: `EOC · ${clusterName} · ${sub.label}`,
                                                                defaultRoleHint:
                                                                  m.roleTitle ||
                                                                  sub.defaultRoleHint ||
                                                                  '',
                                                                defaultTier:
                                                                  m.tier,
                                                              })
                                                            }
                                                          />
                                                        </div>
                                                      </React.Fragment>
                                                    )
                                                  )}
                                                  {isEditMode &&
                                                    !sub.pillLabel && (
                                                      <>
                                                        <div
                                                          className={`w-0.5 h-4 ${lineClass}`}
                                                        />
                                                        <BranchAddTrigger
                                                          title={`Add item to ${sub.label}`}
                                                          isDark={isDark}
                                                          onClick={() =>
                                                            onRequestAdd({
                                                              kind: 'eoc-subcolumn-members',
                                                              clusterId:
                                                                cluster.id,
                                                              subColumnId:
                                                                sub.id,
                                                              branchPath: `EOC · ${clusterName} · ${sub.label}`,
                                                              defaultRoleHint:
                                                                sub.defaultRoleHint ||
                                                                'Mobile Asset',
                                                              defaultTier:
                                                                'member',
                                                            })
                                                          }
                                                        />
                                                      </>
                                                    )}
                                                </div>
                                              )}
                                            </TreeBusItem>
                                          );
                                        }
                                      )}
                                    </div>
                                  </>
                                ) : (
                                  /* Standard Single-Column Cluster */
                                  <>
                                    {cluster.members.map((m) => (
                                      <React.Fragment key={m.id}>
                                        <div
                                          className={`w-0.5 h-5 ${lineClass}`}
                                        />
                                        <div className="mt-3">
                                          <IcsNodeCard
                                            card={m}
                                            branchPath={`EOC · ${clusterName}`}
                                            isEditMode={isEditMode}
                                            isDark={isDark}
                                            isMenuOpen={
                                              menuState?.card.id === m.id
                                            }
                                            onOpenMenu={handleOpenCardMenu}
                                            onViewCard={onRequestView}
                                            onAssignVacant={() =>
                                              onRequestAdd({
                                                kind: 'assign-slot',
                                                cardId: m.id,
                                                branchPath: `EOC · ${clusterName}`,
                                                defaultRoleHint:
                                                  m.roleTitle || '',
                                                defaultTier: m.tier,
                                              })
                                            }
                                          />
                                        </div>
                                      </React.Fragment>
                                    ))}
                                    {isEditMode && (
                                      <>
                                        <div
                                          className={`w-0.5 h-4 ${lineClass}`}
                                        />
                                        <BranchAddTrigger
                                          title={`Add member to ${clusterName}`}
                                          isDark={isDark}
                                          onClick={() =>
                                            onRequestAdd({
                                              kind: 'eoc-cluster-members',
                                              clusterId: cluster.id,
                                              branchPath: `EOC · ${clusterName}`,
                                              defaultRoleHint: '',
                                              defaultTier: 'member',
                                            })
                                          }
                                        />
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                            </TreeBusItem>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </TreeBusItem>

              {/* ----------------------------------------------------------- */}
              {/* BRANCH 3: RDANA (RIGHT)                                     */}
              {/* ----------------------------------------------------------- */}
              <TreeBusItem
                index={2}
                total={3}
                dashedBus
                lineColorClass={strongLineClass}
                dashedColorClass={dashedLineClass}
                gapBeforeContentClass="mb-0"
                pxClass="px-6"
              >
                <div ref={rdanaBranchRef} className="flex flex-col items-center">
                  <IcsBranchPill
                    label="RDANA"
                    isEditMode={isEditMode}
                    isDark={isDark}
                    addTitle="Add Sector column under RDANA"
                    onAdd={() =>
                      onRequestAdd({
                        kind: 'rdana-sectors',
                        branchPath: 'RDANA · Assessment Sectors',
                        defaultRoleHint: 'Sector Lead',
                        defaultTier: 'secondary',
                      })
                    }
                  />
                  <div className={`w-0.5 h-7 ${lineClass}`} />

                  {/* RDANA Team Leader + Admin/Liaison */}
                  <div className="relative flex items-center justify-center">
                    <IcsNodeCard
                      card={chart.rdana.leader}
                      branchPath="RDANA · Team Leader"
                      isEditMode={isEditMode}
                      isDark={isDark}
                      isMenuOpen={menuState?.card.id === chart.rdana.leader.id}
                      onOpenMenu={handleOpenCardMenu}
                      onViewCard={onRequestView}
                      onAssignVacant={() =>
                        onRequestAdd({
                          kind: 'assign-slot',
                          cardId: chart.rdana.leader.id,
                          branchPath: 'RDANA · Team Leader',
                          defaultRoleHint: 'Team Leader',
                          defaultTier: 'command',
                        })
                      }
                    />

                    {(chart.rdana.sideStaff.length > 0 || isEditMode) && (
                      <div className="flex items-center">
                        <div className={`w-6 h-0.5 ${lineClass}`} />
                        <div className="flex items-center gap-3">
                          {chart.rdana.sideStaff.map((staff) => (
                            <IcsNodeCard
                              key={staff.id}
                              card={staff}
                              branchPath="RDANA · Admin / Liaison"
                              isEditMode={isEditMode}
                              isDark={isDark}
                              isMenuOpen={menuState?.card.id === staff.id}
                              onOpenMenu={handleOpenCardMenu}
                              onViewCard={onRequestView}
                              onAssignVacant={() =>
                                onRequestAdd({
                                  kind: 'assign-slot',
                                  cardId: staff.id,
                                  branchPath: `RDANA · ${
                                    staff.roleTitle || 'Admin / Liaison'
                                  }`,
                                  defaultRoleHint:
                                    staff.roleTitle || 'Admin/Liaison',
                                  defaultTier: staff.tier,
                                })
                              }
                            />
                          ))}
                          {isEditMode && (
                            <BranchAddTrigger
                              title="Add Admin / Liaison to RDANA"
                              isDark={isDark}
                              onClick={() =>
                                onRequestAdd({
                                  kind: 'rdana-side-staff',
                                  branchPath: 'RDANA · Admin / Liaison',
                                  defaultRoleHint: 'Admin/Liaison',
                                  defaultTier: 'staff',
                                })
                              }
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Connector down to RDANA Sectors */}
                  {chart.rdana.sectors.length > 0 && (
                    <>
                      <div className={`w-0.5 h-8 ${lineClass}`} />
                      <div className="flex items-start justify-center">
                        {chart.rdana.sectors.map((sec, idx) => {
                          const sectorName = sec.lead.roleTitle || 'Sector';
                          return (
                            <TreeBusItem
                              key={sec.id}
                              index={idx}
                              total={chart.rdana.sectors.length}
                              lineColorClass={lineClass}
                              pxClass="px-2"
                            >
                              <div className="flex flex-col items-center">
                                <IcsNodeCard
                                  card={sec.lead}
                                  branchPath={`RDANA · ${sectorName}`}
                                  isEditMode={isEditMode}
                                  isDark={isDark}
                                  isMenuOpen={
                                    menuState?.card.id === sec.lead.id
                                  }
                                  onOpenMenu={handleOpenCardMenu}
                                  onViewCard={onRequestView}
                                  onAssignVacant={() =>
                                    onRequestAdd({
                                      kind: 'assign-slot',
                                      cardId: sec.lead.id,
                                      branchPath: `RDANA · ${sectorName}`,
                                      defaultRoleHint: sectorName,
                                      defaultTier: 'secondary',
                                    })
                                  }
                                />

                                {sec.members.map((m) => (
                                  <React.Fragment key={m.id}>
                                    <div className={`w-0.5 h-4 ${lineClass}`} />
                                    <div className="mt-3">
                                      <IcsNodeCard
                                        card={m}
                                        branchPath={`RDANA · ${sectorName}`}
                                        isEditMode={isEditMode}
                                        isDark={isDark}
                                        isMenuOpen={menuState?.card.id === m.id}
                                        onOpenMenu={handleOpenCardMenu}
                                        onViewCard={onRequestView}
                                        onAssignVacant={() =>
                                          onRequestAdd({
                                            kind: 'assign-slot',
                                            cardId: m.id,
                                            branchPath: `RDANA · ${sectorName}`,
                                            defaultRoleHint:
                                              m.roleTitle || 'AGENCY REP',
                                            defaultTier: m.tier,
                                          })
                                        }
                                      />
                                    </div>
                                  </React.Fragment>
                                ))}

                                {isEditMode && (
                                  <>
                                    <div className={`w-0.5 h-4 ${lineClass}`} />
                                    <BranchAddTrigger
                                      title={`Add agency rep to ${sectorName}`}
                                      isDark={isDark}
                                      onClick={() =>
                                        onRequestAdd({
                                          kind: 'rdana-sector-members',
                                          sectorId: sec.id,
                                          branchPath: `RDANA · ${sectorName}`,
                                          defaultRoleHint: 'AGENCY REP',
                                          defaultTier: 'member',
                                        })
                                      }
                                    />
                                  </>
                                )}
                              </div>
                            </TreeBusItem>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </TreeBusItem>
            </div>
            </div>
          </div>
        </div>
        </div>

        {/* Portaled 3-Dots Card Menu (Edit Mode: View / Remove) */}
        <IcsCardActionMenu
          menuState={menuState}
          isDark={isDark}
          onClose={() => setMenuState(null)}
          onView={onRequestView}
          onRemove={onRemoveCard}
        />
      </div>
    </IcsHighlightedCardsContext.Provider>
  );
}
