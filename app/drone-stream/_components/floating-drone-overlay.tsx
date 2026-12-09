'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Drone,
  Expand,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minus,
  Move,
  Shrink,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

export type FloatingCorner = 'bottom-right' | 'bottom-left' | 'top-left' | 'top-right';
export type FloatingSize = 'compact' | 'expanded';

export interface FloatingOverlayStream {
  id: string;
  name: string;
}

interface FloatingDroneOverlayProps {
  streams: FloatingOverlayStream[];
  mediaStreams: Record<string, MediaStream | null>;
  liveMap: Record<string, boolean>;
  isDark: boolean;
  onMaximize: () => void;
  onClose: () => void;
}

interface FloatingOverlayPrefs {
  corner: FloatingCorner;
  size: FloatingSize;
}

const PREFS_STORAGE_KEY = 'pdrrmo_drone_floating_overlay_prefs_v1';
const SIZE_WIDTHS: Record<FloatingSize, number> = { compact: 360, expanded: 520 };
const CORNER_ORDER: FloatingCorner[] = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
const EDGE_OFFSET_SIDE = 20;
const EDGE_OFFSET_BOTTOM = 20;
const EDGE_OFFSET_TOP = 80; // clear the top navigation bar
const DEFAULT_PREFS: FloatingOverlayPrefs = { corner: 'bottom-right', size: 'compact' };

const CORNER_LABELS: Record<FloatingCorner, string> = {
  'bottom-right': 'Bottom-Right',
  'bottom-left': 'Bottom-Left',
  'top-left': 'Top-Left',
  'top-right': 'Top-Right',
};

function loadPrefs(): FloatingOverlayPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<FloatingOverlayPrefs>;
    return {
      corner: CORNER_ORDER.includes(parsed.corner as FloatingCorner)
        ? (parsed.corner as FloatingCorner)
        : DEFAULT_PREFS.corner,
      size: parsed.size === 'expanded' ? 'expanded' : 'compact',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getCornerStyle(corner: FloatingCorner): React.CSSProperties {
  return {
    top: corner.startsWith('top') ? EDGE_OFFSET_TOP : undefined,
    bottom: corner.startsWith('bottom') ? EDGE_OFFSET_BOTTOM : undefined,
    left: corner.endsWith('left') ? EDGE_OFFSET_SIDE : undefined,
    right: corner.endsWith('right') ? EDGE_OFFSET_SIDE : undefined,
  };
}

// =============================================================================
// FLOATING VIDEO (mirrors the live MediaStream of the hidden console tile)
// =============================================================================

interface FloatingVideoProps {
  name: string;
  index: number;
  mediaStream: MediaStream | null;
  isLive: boolean;
  muted: boolean;
  showLabel: boolean;
}

function FloatingVideo({ name, index, mediaStream, isLive, muted, showLabel }: FloatingVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Attach the SAME MediaStream that the console tile is receiving.
  // No new RTCPeerConnection / WHEP negotiation happens here.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== mediaStream) {
      el.srcObject = mediaStream;
    }
    if (mediaStream) {
      el.play().catch(() => {
        // Autoplay can be rejected when unmuted without a gesture; ignore.
      });
    }
  }, [mediaStream]);

  useEffect(() => {
    const el = videoRef.current;
    if (el) el.muted = muted;
  }, [muted]);

  // Detach only our local sink on unmount (tracks keep flowing to the console tile)
  useEffect(() => {
    const el = videoRef.current;
    return () => {
      if (el) el.srcObject = null;
    };
  }, []);

  const hasVideo = Boolean(mediaStream) && isLive;

  return (
    <div className="relative w-full h-full min-h-0 bg-black overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`w-full h-full object-contain transition-opacity duration-200 ${
          hasVideo ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {!hasVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
          <span className="text-[10px] font-semibold tracking-wide">Reconnecting feed…</span>
        </div>
      )}

      {showLabel && (
        <div className="absolute top-1.5 left-1.5 max-w-[85%] flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-sm">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              hasVideo ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-[10px] font-bold text-white truncate">
            {index + 1}. {name}
          </span>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// FLOATING DRONE OVERLAY (Picture-in-Picture window rendered into document.body)
// =============================================================================

export function FloatingDroneOverlay({
  streams,
  mediaStreams,
  liveMap,
  isDark,
  onMaximize,
  onClose,
}: FloatingDroneOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [prefs, setPrefs] = useState<FloatingOverlayPrefs>(loadPrefs);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('all');
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === 'undefined' ? 1440 : window.innerWidth
  );

  // Persist corner / size preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [prefs]);

  // Track viewport width so the overlay never overflows small screens
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const liveCount = useMemo(
    () => streams.filter((s) => liveMap[s.id]).length,
    [streams, liveMap]
  );

  // Fallback to grid view if the selected stream disappeared
  const effectiveSelectedId =
    selectedId !== 'all' && streams.some((s) => s.id === selectedId) ? selectedId : 'all';

  const visibleStreams = useMemo(
    () =>
      effectiveSelectedId === 'all'
        ? streams
        : streams.filter((s) => s.id === effectiveSelectedId),
    [streams, effectiveSelectedId]
  );

  const gridCols = visibleStreams.length <= 1 ? 1 : visibleStreams.length <= 4 ? 2 : 3;
  const gridRows = Math.max(1, Math.ceil(visibleStreams.length / gridCols));

  const width = Math.min(SIZE_WIDTHS[prefs.size], viewportWidth - EDGE_OFFSET_SIDE * 2);
  const videoHeight = Math.round((width * 9) / 16);

  const cycleCorner = useCallback(() => {
    setPrefs((prev) => {
      const idx = CORNER_ORDER.indexOf(prev.corner);
      return { ...prev, corner: CORNER_ORDER[(idx + 1) % CORNER_ORDER.length] };
    });
  }, []);

  const toggleSize = useCallback(() => {
    setPrefs((prev) => ({ ...prev, size: prev.size === 'compact' ? 'expanded' : 'compact' }));
  }, []);

  // ---------------------------------------------------------------------------
  // Drag-to-move with snap to nearest corner on release
  // ---------------------------------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setDragOffset({ x: 0, y: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    setDragOffset({ x: e.clientX - start.x, y: e.clientY - start.y });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer capture may already be released
    }

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const vertical = centerY < window.innerHeight / 2 ? 'top' : 'bottom';
      const horizontal = centerX < window.innerWidth / 2 ? 'left' : 'right';
      const nextCorner = `${vertical}-${horizontal}` as FloatingCorner;
      setPrefs((prev) => (prev.corner === nextCorner ? prev : { ...prev, corner: nextCorner }));
    }
    setDragOffset(null);
  };

  if (typeof document === 'undefined') return null;

  const isDragging = dragOffset !== null;
  const positionStyle: React.CSSProperties = {
    ...getCornerStyle(prefs.corner),
    transform: dragOffset ? `translate(${dragOffset.x}px, ${dragOffset.y}px)` : undefined,
  };

  const iconButtonClass = `h-6 w-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
    isDark
      ? 'text-slate-300 hover:text-white hover:bg-slate-700/70'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
  }`;

  // ---------------------------------------------------------------------------
  // Collapsed status pill
  // ---------------------------------------------------------------------------
  if (isCollapsed) {
    return createPortal(
      <div
        ref={containerRef}
        style={positionStyle}
        className={`fixed z-[9990] flex items-center gap-1 pl-1 pr-1 py-1 rounded-full border shadow-2xl backdrop-blur-xl ${
          isDark ? 'bg-[#0F172A]/95 border-[#1E293B]' : 'bg-white/95 border-[#CBD5E1]'
        }`}
        role="region"
        aria-label="Drone stream floating overlay (minimized)"
      >
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          title="Restore floating drone stream"
          className={`h-8 pl-2 pr-3 rounded-full flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors ${
            isDark ? 'text-slate-100 hover:bg-slate-800' : 'text-slate-800 hover:bg-slate-100'
          }`}
        >
          <span className="relative flex items-center justify-center w-5 h-5 rounded-full bg-[#004AC6] text-white">
            <Drone className="w-3 h-3" />
          </span>
          <span>Drone Stream</span>
          <span className="flex items-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                liveCount > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
              }`}
            />
            <span className={liveCount > 0 ? 'text-emerald-500' : 'text-slate-400'}>
              {liveCount}/{streams.length} Live
            </span>
          </span>
        </button>
        <button type="button" onClick={onMaximize} title="Open Drone Stream Console" className={iconButtonClass}>
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={onClose} title="Close floating overlay" className={iconButtonClass}>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>,
      document.body
    );
  }

  // ---------------------------------------------------------------------------
  // Full floating window
  // ---------------------------------------------------------------------------
  return createPortal(
    <div
      ref={containerRef}
      style={{ ...positionStyle, width }}
      className={`fixed z-[9990] rounded-2xl overflow-hidden border shadow-2xl backdrop-blur-xl ${
        isDragging ? '' : 'transition-[width] duration-200'
      } ${isDark ? 'bg-[#0F172A]/95 border-[#1E293B]' : 'bg-white/95 border-[#CBD5E1]'}`}
      role="region"
      aria-label="Drone stream floating overlay"
    >
      {/* Header / drag handle */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${isDark ? 'border-b border-[#1E293B]' : 'border-b border-slate-200'}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex items-center justify-center w-5 h-5 rounded-md bg-[#004AC6] text-white shrink-0">
            <Drone className="w-3 h-3" />
          </span>
          <span
            className={`text-xs font-bold truncate ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
          >
            Drone Stream
          </span>
          <span
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
              liveCount > 0
                ? 'bg-emerald-500/15 text-emerald-500'
                : isDark
                  ? 'bg-slate-700/60 text-slate-300'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                liveCount > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
              }`}
            />
            {liveCount}/{streams.length} Live
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={cycleCorner}
            title={`Move to next corner (currently ${CORNER_LABELS[prefs.corner]})`}
            className={iconButtonClass}
          >
            <Move className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleSize}
            title={prefs.size === 'compact' ? 'Expand overlay' : 'Compact overlay'}
            className={iconButtonClass}
          >
            {prefs.size === 'compact' ? (
              <Expand className="w-3.5 h-3.5" />
            ) : (
              <Shrink className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            title="Minimize to pill"
            className={iconButtonClass}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onMaximize}
            title="Return to Drone Stream Console"
            className={iconButtonClass}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close floating overlay"
            className={`h-6 w-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              isDark
                ? 'text-slate-300 hover:text-white hover:bg-rose-600/80'
                : 'text-slate-600 hover:text-white hover:bg-rose-600'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Stream selector (only for multi-drone sessions) */}
      {streams.length > 1 && (
        <div
          className={`flex items-center gap-1 px-2 py-1 overflow-x-auto ${
            isDark ? 'border-b border-[#1E293B]' : 'border-b border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setSelectedId('all')}
            className={`h-5 px-2 rounded-md text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
              effectiveSelectedId === 'all'
                ? 'bg-[#004AC6] text-white'
                : isDark
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            All
          </button>
          {streams.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(s.id)}
              title={s.name}
              className={`h-5 px-2 rounded-md text-[10px] font-bold flex items-center gap-1 shrink-0 max-w-[120px] cursor-pointer transition-colors ${
                effectiveSelectedId === s.id
                  ? 'bg-[#004AC6] text-white'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  liveMap[s.id] ? 'bg-emerald-400' : 'bg-slate-400'
                }`}
              />
              <span className="truncate">
                {idx + 1}. {s.name}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Video area */}
      <div className="relative bg-black" style={{ height: videoHeight }}>
        <div
          className="grid gap-0.5 w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
          }}
          onDoubleClick={onMaximize}
          title="Double-click to open the Drone Stream Console"
        >
          {visibleStreams.map((s) => (
            <FloatingVideo
              key={s.id}
              name={s.name}
              index={streams.findIndex((item) => item.id === s.id)}
              mediaStream={mediaStreams[s.id] ?? null}
              isLive={Boolean(liveMap[s.id])}
              muted={isMuted}
              showLabel={streams.length > 1 || prefs.size === 'expanded'}
            />
          ))}
        </div>

        {/* Audio toggle */}
        <button
          type="button"
          onClick={() => setIsMuted((m) => !m)}
          title={isMuted ? 'Unmute drone audio' : 'Mute drone audio'}
          className="absolute bottom-1.5 right-1.5 h-6 w-6 rounded-md flex items-center justify-center bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm cursor-pointer transition-colors"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>,
    document.body
  );
}
