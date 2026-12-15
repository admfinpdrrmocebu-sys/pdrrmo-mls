'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/lib/supabase/client';
import {
  cloneIcsChart,
  createVacantIcsTemplate,
  type IcsChartData,
} from '@/app/eoc-management/_components/ics-types';
import {
  formatIsoEocTimestamp,
  type EocAlertCode,
  type EocRecord,
  type EocStatus,
} from '@/app/eoc-management/_components/types';

interface EocDisasterDbRow {
  id: string;
  disaster_code: string;
  eoc_activation_id: string | null;
  code_name: string;
  disaster_type: string;
  status: EocStatus;
  alert_code: EocAlertCode;
  activated_by: string | null;
  activated_by_name: string;
  activated_at: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

interface EocIcsChartDbRow {
  id: string;
  disaster_id: string | null;
  is_default_template: boolean;
  chart_data: IcsChartData;
  updated_by: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface EocIcsStoreState {
  defaultIcsTemplate: IcsChartData;
  records: EocRecord[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
}

export interface CreateEocDisasterInput {
  disasterCode: string;
  eocActivationId?: string | null;
  codeName: string;
  type: string;
  status: EocStatus;
  alertCode: EocAlertCode;
  activatedById?: string | null;
  activatedByName: string;
}

export interface EocMutationResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface EocActorMeta {
  userId?: string | null;
  userName?: string | null;
}

const INITIAL_VACANT_TEMPLATE: IcsChartData = createVacantIcsTemplate();

const INITIAL_STORE_STATE: EocIcsStoreState = {
  defaultIcsTemplate: INITIAL_VACANT_TEMPLATE,
  records: [],
  isLoading: true,
  hasLoaded: false,
  error: null,
};

let currentState: EocIcsStoreState = INITIAL_STORE_STATE;
const listeners = new Set<() => void>();
let activeSubscribers = 0;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let inFlightFetch: Promise<void> | null = null;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function setStoreState(patch: Partial<EocIcsStoreState>) {
  currentState = { ...currentState, ...patch };
  emitChange();
}

function mapDbRowToEocRecord(
  row: EocDisasterDbRow,
  icsChart?: IcsChartData
): EocRecord {
  return {
    id: row.id,
    disasterCode: row.disaster_code,
    eocActivationId: row.eoc_activation_id,
    codeName: row.code_name,
    type: row.disaster_type,
    status: row.status,
    alertCode: row.alert_code,
    activatedAt: formatIsoEocTimestamp(row.activated_at),
    updatedAt: formatIsoEocTimestamp(row.updated_at),
    activatedBy: row.activated_by_name,
    icsChart,
  };
}

export async function refreshEocIcsStore(): Promise<void> {
  if (inFlightFetch) return inFlightFetch;

  inFlightFetch = (async () => {
    if (!currentState.hasLoaded) {
      setStoreState({ isLoading: true, error: null });
    }

    try {
      const [disastersRes, chartsRes] = await Promise.all([
        supabase
          .from('eoc_disasters')
          .select('*')
          .order('activated_at', { ascending: false }),
        supabase.from('eoc_ics_charts').select('*'),
      ]);

      if (disastersRes.error) {
        setStoreState({
          isLoading: false,
          hasLoaded: true,
          error: disastersRes.error.message,
        });
        return;
      }

      if (chartsRes.error) {
        setStoreState({
          isLoading: false,
          hasLoaded: true,
          error: chartsRes.error.message,
        });
        return;
      }

      const chartRows = (chartsRes.data ?? []) as EocIcsChartDbRow[];
      const defaultChartRow = chartRows.find((c) => c.is_default_template);
      const defaultTemplate = defaultChartRow?.chart_data
        ? cloneIcsChart(defaultChartRow.chart_data)
        : createVacantIcsTemplate();

      const chartByDisasterId = new Map<string, IcsChartData>();
      for (const row of chartRows) {
        if (row.disaster_id && row.chart_data) {
          chartByDisasterId.set(row.disaster_id, cloneIcsChart(row.chart_data));
        }
      }

      const disasterRows = (disastersRes.data ?? []) as EocDisasterDbRow[];
      const mappedRecords = disasterRows.map((row) =>
        mapDbRowToEocRecord(
          row,
          chartByDisasterId.get(row.id) ?? cloneIcsChart(defaultTemplate)
        )
      );

      setStoreState({
        defaultIcsTemplate: defaultTemplate,
        records: mappedRecords,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load EOC data.';
      setStoreState({
        isLoading: false,
        hasLoaded: true,
        error: message,
      });
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}

function startRealtimeIfNeeded() {
  if (realtimeChannel || typeof window === 'undefined') return;
  realtimeChannel = supabase
    .channel('eoc-disasters-ics-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'eoc_disasters' },
      () => {
        void refreshEocIcsStore();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'eoc_ics_charts' },
      () => {
        void refreshEocIcsStore();
      }
    )
    .subscribe();
}

function stopRealtimeIfUnused() {
  if (activeSubscribers <= 0 && realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): EocIcsStoreState {
  return currentState;
}

function getServerSnapshot(): EocIcsStoreState {
  return INITIAL_STORE_STATE;
}

export async function createEocDisasterRecord(
  input: CreateEocDisasterInput
): Promise<EocMutationResult<EocRecord>> {
  try {
    const { data, error } = await supabase
      .from('eoc_disasters')
      .insert({
        disaster_code: input.disasterCode,
        eoc_activation_id: input.eocActivationId ?? null,
        code_name: input.codeName,
        disaster_type: input.type,
        status: input.status,
        alert_code: input.alertCode,
        activated_by: input.activatedById ?? null,
        activated_by_name: input.activatedByName,
        updated_by: input.activatedById ?? null,
      })
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to add disaster record.',
      };
    }

    const row = data as EocDisasterDbRow;
    const clonedChart = cloneIcsChart(currentState.defaultIcsTemplate);

    // Seed this disaster's dedicated ICS chart cloned from the current default template
    const { error: chartErr } = await supabase.from('eoc_ics_charts').insert({
      disaster_id: row.id,
      is_default_template: false,
      chart_data: clonedChart,
      updated_by: input.activatedById ?? null,
      updated_by_name: input.activatedByName,
    });

    if (chartErr) {
      console.warn('Could not initialize per-disaster ICS chart:', chartErr.message);
    }

    const mapped = mapDbRowToEocRecord(row, clonedChart);
    setStoreState({
      records: [mapped, ...currentState.records.filter((r) => r.id !== mapped.id)],
      error: null,
    });

    return { ok: true, data: mapped };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to add disaster record.',
    };
  }
}

export async function updateEocDisasterRecord(
  disasterId: string,
  patch: Partial<Pick<EocRecord, 'codeName' | 'type' | 'status' | 'alertCode'>>,
  actor?: EocActorMeta
): Promise<EocMutationResult<EocRecord>> {
  try {
    const payload: Record<string, unknown> = {};
    if (patch.codeName !== undefined) payload.code_name = patch.codeName;
    if (patch.type !== undefined) payload.disaster_type = patch.type;
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.alertCode !== undefined) payload.alert_code = patch.alertCode;
    if (actor?.userId !== undefined) payload.updated_by = actor.userId;

    const { data, error } = await supabase
      .from('eoc_disasters')
      .update(payload)
      .eq('id', disasterId)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to update disaster record.',
      };
    }

    const row = data as EocDisasterDbRow;
    const existing = currentState.records.find((r) => r.id === disasterId);
    const updated = mapDbRowToEocRecord(row, existing?.icsChart);

    setStoreState({
      records: currentState.records.map((r) =>
        r.id === disasterId ? updated : r
      ),
      error: null,
    });

    return { ok: true, data: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to update disaster record.',
    };
  }
}

export async function deleteEocDisasterRecord(
  disasterId: string
): Promise<EocMutationResult> {
  try {
    const { error } = await supabase
      .from('eoc_disasters')
      .delete()
      .eq('id', disasterId);

    if (error) {
      return { ok: false, error: error.message };
    }

    setStoreState({
      records: currentState.records.filter((r) => r.id !== disasterId),
      error: null,
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to delete disaster record.',
    };
  }
}

export async function updateDefaultIcsChart(
  updater: (prev: IcsChartData) => IcsChartData,
  actor?: EocActorMeta
): Promise<EocMutationResult> {
  const prevTemplate = currentState.defaultIcsTemplate;
  const nextTemplate = cloneIcsChart(updater(cloneIcsChart(prevTemplate)));

  // Optimistic update
  setStoreState({ defaultIcsTemplate: nextTemplate, error: null });

  try {
    const { data: existing, error: findErr } = await supabase
      .from('eoc_ics_charts')
      .select('id')
      .eq('is_default_template', true)
      .maybeSingle();

    if (findErr) {
      setStoreState({ defaultIcsTemplate: prevTemplate, error: findErr.message });
      return { ok: false, error: findErr.message };
    }

    if (existing?.id) {
      const { error: updErr } = await supabase
        .from('eoc_ics_charts')
        .update({
          chart_data: nextTemplate,
          updated_by: actor?.userId ?? null,
          updated_by_name: actor?.userName ?? null,
        })
        .eq('id', existing.id);

      if (updErr) {
        setStoreState({ defaultIcsTemplate: prevTemplate, error: updErr.message });
        return { ok: false, error: updErr.message };
      }
    } else {
      const { error: insErr } = await supabase.from('eoc_ics_charts').insert({
        disaster_id: null,
        is_default_template: true,
        chart_data: nextTemplate,
        updated_by: actor?.userId ?? null,
        updated_by_name: actor?.userName ?? null,
      });

      if (insErr) {
        setStoreState({ defaultIcsTemplate: prevTemplate, error: insErr.message });
        return { ok: false, error: insErr.message };
      }
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save default ICS template.';
    setStoreState({ defaultIcsTemplate: prevTemplate, error: message });
    return { ok: false, error: message };
  }
}

export async function updateDisasterIcsChart(
  disasterId: string,
  updater: (prev: IcsChartData) => IcsChartData,
  actor?: EocActorMeta
): Promise<EocMutationResult> {
  const prevRecords = currentState.records;
  const target = prevRecords.find((r) => r.id === disasterId);
  const base = target?.icsChart
    ? cloneIcsChart(target.icsChart)
    : cloneIcsChart(currentState.defaultIcsTemplate);
  const nextChart = cloneIcsChart(updater(base));

  // Optimistic update
  setStoreState({
    records: prevRecords.map((r) =>
      r.id === disasterId ? { ...r, icsChart: nextChart } : r
    ),
    error: null,
  });

  try {
    const { data: existing, error: findErr } = await supabase
      .from('eoc_ics_charts')
      .select('id')
      .eq('disaster_id', disasterId)
      .maybeSingle();

    if (findErr) {
      setStoreState({ records: prevRecords, error: findErr.message });
      return { ok: false, error: findErr.message };
    }

    if (existing?.id) {
      const { error: updErr } = await supabase
        .from('eoc_ics_charts')
        .update({
          chart_data: nextChart,
          updated_by: actor?.userId ?? null,
          updated_by_name: actor?.userName ?? null,
        })
        .eq('id', existing.id);

      if (updErr) {
        setStoreState({ records: prevRecords, error: updErr.message });
        return { ok: false, error: updErr.message };
      }
    } else {
      const { error: insErr } = await supabase.from('eoc_ics_charts').insert({
        disaster_id: disasterId,
        is_default_template: false,
        chart_data: nextChart,
        updated_by: actor?.userId ?? null,
        updated_by_name: actor?.userName ?? null,
      });

      if (insErr) {
        setStoreState({ records: prevRecords, error: insErr.message });
        return { ok: false, error: insErr.message };
      }
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save disaster ICS chart.';
    setStoreState({ records: prevRecords, error: message });
    return { ok: false, error: message };
  }
}

export function useEocIcsStore() {
  useEffect(() => {
    activeSubscribers += 1;
    startRealtimeIfNeeded();
    if (!currentState.hasLoaded) {
      void refreshEocIcsStore();
    }
    return () => {
      activeSubscribers -= 1;
      stopRealtimeIfUnused();
    };
  }, []);

  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const refresh = useCallback(() => refreshEocIcsStore(), []);

  const addDisaster = useCallback(
    (input: CreateEocDisasterInput) => createEocDisasterRecord(input),
    []
  );

  const updateDisaster = useCallback(
    (
      disasterId: string,
      patch: Partial<Pick<EocRecord, 'codeName' | 'type' | 'status' | 'alertCode'>>,
      actor?: EocActorMeta
    ) => updateEocDisasterRecord(disasterId, patch, actor),
    []
  );

  const deleteDisaster = useCallback(
    (disasterId: string) => deleteEocDisasterRecord(disasterId),
    []
  );

  const updateDefaultIcs = useCallback(
    (updater: (prev: IcsChartData) => IcsChartData, actor?: EocActorMeta) =>
      updateDefaultIcsChart(updater, actor),
    []
  );

  const updateDisasterIcs = useCallback(
    (
      disasterId: string,
      updater: (prev: IcsChartData) => IcsChartData,
      actor?: EocActorMeta
    ) => updateDisasterIcsChart(disasterId, updater, actor),
    []
  );

  return {
    defaultIcsTemplate: state.defaultIcsTemplate,
    records: state.records,
    isLoading: state.isLoading,
    hasLoaded: state.hasLoaded,
    error: state.error,
    refresh,
    addDisaster,
    updateDisaster,
    deleteDisaster,
    updateDefaultIcs,
    updateDisasterIcs,
  };
}
