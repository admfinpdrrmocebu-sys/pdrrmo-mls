'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth';

export type EocStage = 'active' | 'post_disaster' | 'deactivated';
export type EocLiveStage = 'standby' | 'active' | 'post_disaster';

export interface EocActivationRecord {
  id: string;
  is_active: boolean;
  stage?: EocStage | null;
  disaster_type: string;
  details_message: string;
  activated_by: string | null;
  activated_by_name: string;
  activated_date: string;
  activated_time: string;
  activated_at: string;
  ended_by?: string | null;
  ended_by_name?: string | null;
  ended_at?: string | null;
  deactivated_by?: string | null;
  deactivated_by_name?: string | null;
  deactivated_at?: string | null;
  activation_announcement_id?: string | null;
  post_disaster_announcement_id?: string | null;
  deactivation_announcement_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export function resolveEocRecordStage(record: EocActivationRecord): EocStage {
  if (
    record.stage === 'active' ||
    record.stage === 'post_disaster' ||
    record.stage === 'deactivated'
  ) {
    return record.stage;
  }
  return record.is_active ? 'active' : 'deactivated';
}

interface EocContextType {
  activeEoc: EocActivationRecord | null;
  eocStage: EocLiveStage;
  isEocActive: boolean;
  isPostDisaster: boolean;
  isLoadingEoc: boolean;
  refreshEocStatus: () => Promise<void>;
  broadcastEocUpdate: () => void;
}

const EOC_BROADCAST_CHANNEL = 'pdrrmo_eoc_sync';

const EocContext = createContext<EocContextType>({
  activeEoc: null,
  eocStage: 'standby',
  isEocActive: false,
  isPostDisaster: false,
  isLoadingEoc: false,
  refreshEocStatus: async () => {},
  broadcastEocUpdate: () => {},
});

export function EocProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [activeEoc, setActiveEoc] = useState<EocActivationRecord | null>(null);
  const [isLoadingEoc, setIsLoadingEoc] = useState(false);

  const fetchActiveEoc = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('eoc_activations')
        .select('*')
        .eq('is_active', true)
        .order('activated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        // Gracefully handle table not yet migrated
        if (!error.message.toLowerCase().includes('does not exist')) {
          console.warn('Could not load EOC status:', error.message);
        }
        return;
      }

      setActiveEoc((data as EocActivationRecord | null) ?? null);
    } catch (err) {
      console.warn('Error checking EOC status:', err);
    } finally {
      setIsLoadingEoc(false);
    }
  }, []);

  const broadcastEocUpdate = useCallback(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    try {
      const ch = new BroadcastChannel(EOC_BROADCAST_CHANNEL);
      ch.postMessage({ type: 'EOC_STATUS_UPDATED', at: Date.now() });
      ch.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    let active = true;

    const loadInitial = async () => {
      await Promise.resolve();
      if (!active) return;
      await fetchActiveEoc();
    };
    void loadInitial();

    // Realtime subscription for instant cross-terminal navbar & status updates
    const channel = supabase
      .channel(`eoc-global-status-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'eoc_activations' },
        () => {
          if (active) void fetchActiveEoc();
        }
      )
      .subscribe();

    // Same-browser multi-tab sync
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel(EOC_BROADCAST_CHANNEL);
        bc.onmessage = (event) => {
          if (active && event.data?.type === 'EOC_STATUS_UPDATED') {
            void fetchActiveEoc();
          }
        };
      } catch {
        // Ignore BroadcastChannel errors
      }
    }

    return () => {
      active = false;
      supabase.removeChannel(channel);
      bc?.close();
    };
  }, [isAuthenticated, user, fetchActiveEoc]);

  // Clear state cleanly when signed out without synchronous setState in effect
  const effectiveActiveEoc = isAuthenticated ? activeEoc : null;

  const value = useMemo<EocContextType>(() => {
    const resolvedStage = effectiveActiveEoc
      ? resolveEocRecordStage(effectiveActiveEoc)
      : 'deactivated';
    const liveStage: EocLiveStage =
      resolvedStage === 'active'
        ? 'active'
        : resolvedStage === 'post_disaster'
        ? 'post_disaster'
        : 'standby';

    return {
      activeEoc: effectiveActiveEoc,
      eocStage: liveStage,
      isEocActive: liveStage === 'active' || liveStage === 'post_disaster',
      isPostDisaster: liveStage === 'post_disaster',
      isLoadingEoc,
      refreshEocStatus: fetchActiveEoc,
      broadcastEocUpdate,
    };
  }, [effectiveActiveEoc, isLoadingEoc, fetchActiveEoc, broadcastEocUpdate]);

  return <EocContext.Provider value={value}>{children}</EocContext.Provider>;
}

export function useEoc(): EocContextType {
  return useContext(EocContext);
}
