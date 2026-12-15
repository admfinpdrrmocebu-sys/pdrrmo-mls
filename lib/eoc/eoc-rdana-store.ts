'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/lib/supabase/client';
import {
  formatRdanaTimestamp,
  type DisasterRdanaRecord,
  type RdanaArchiveMeta,
  type RdanaFormData,
  type RdanaFormEntry,
  type RdanaFormNumber,
} from '@/app/eoc-management/rdana/_components/rdana-types';

interface RdanaFormDbRow {
  id: string;
  disaster_id: string;
  form_number: number;
  status: 'submitted' | 'draft';
  form_data: RdanaFormData;
  updated_at: string;
}

interface RdanaArchiveDbRow {
  id: string;
  disaster_id: string;
  file_name: string;
  storage_path: string | null;
  file_url: string | null;
  file_size_bytes: number;
  forms_included: number[];
  snapshot_data: {
    form1?: RdanaFormEntry;
    form2?: RdanaFormEntry;
  } | null;
  archived_by: string | null;
  archived_by_name: string;
  archived_at: string;
}

export interface EocRdanaStoreSnapshot {
  byDisaster: Record<string, DisasterRdanaRecord>;
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
}

export interface RdanaMutationResult {
  ok: boolean;
  error?: string;
}

const UNARCHIVED_META: RdanaArchiveMeta = {
  archived: false,
  archivedAt: null,
  archivedBy: null,
  fileName: null,
  snapshotData: null,
};

function createEmptyDisasterRdana(): DisasterRdanaRecord {
  return {
    form1: {
      formNumber: 1,
      status: 'not_created',
      updatedAt: null,
      data: null,
    },
    form2: {
      formNumber: 2,
      status: 'not_created',
      updatedAt: null,
      data: null,
    },
    archive: { ...UNARCHIVED_META },
  };
}

const EMPTY_DISASTER_RDANA: DisasterRdanaRecord = createEmptyDisasterRdana();

const INITIAL_SNAPSHOT: EocRdanaStoreSnapshot = {
  byDisaster: {},
  isLoading: true,
  hasLoaded: false,
  error: null,
};

let currentSnapshot: EocRdanaStoreSnapshot = INITIAL_SNAPSHOT;
const listeners = new Set<() => void>();
let activeSubscribers = 0;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let inFlightFetch: Promise<void> | null = null;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function setSnapshot(patch: Partial<EocRdanaStoreSnapshot>) {
  currentSnapshot = { ...currentSnapshot, ...patch };
  emitChange();
}

function formatIsoTimestamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatRdanaTimestamp(parsed);
}

export async function refreshEocRdanaStore(): Promise<void> {
  if (inFlightFetch) return inFlightFetch;

  inFlightFetch = (async () => {
    if (!currentSnapshot.hasLoaded) {
      setSnapshot({ isLoading: true, error: null });
    }

    try {
      const [formsRes, archivesRes] = await Promise.all([
        supabase.from('eoc_rdana_forms').select('*'),
        supabase.from('eoc_rdana_archives').select('*'),
      ]);

      if (formsRes.error) {
        setSnapshot({
          isLoading: false,
          hasLoaded: true,
          error: formsRes.error.message,
        });
        return;
      }

      if (archivesRes.error) {
        setSnapshot({
          isLoading: false,
          hasLoaded: true,
          error: archivesRes.error.message,
        });
        return;
      }

      const nextMap: Record<string, DisasterRdanaRecord> = {};

      const ensureEntry = (disasterId: string): DisasterRdanaRecord => {
        if (!nextMap[disasterId]) {
          nextMap[disasterId] = createEmptyDisasterRdana();
        }
        return nextMap[disasterId];
      };

      for (const row of (formsRes.data ?? []) as RdanaFormDbRow[]) {
        const record = ensureEntry(row.disaster_id);
        const entry: RdanaFormEntry = {
          formNumber: row.form_number === 2 ? 2 : 1,
          status: row.status === 'submitted' ? 'submitted' : 'not_created',
          updatedAt: formatIsoTimestamp(row.updated_at),
          data: row.form_data ?? null,
        };
        if (entry.formNumber === 1) {
          record.form1 = entry;
        } else {
          record.form2 = entry;
        }
      }

      for (const row of (archivesRes.data ?? []) as RdanaArchiveDbRow[]) {
        const record = ensureEntry(row.disaster_id);
        const snapForm1 = row.snapshot_data?.form1 ?? record.form1;
        const snapForm2 = row.snapshot_data?.form2 ?? record.form2;
        record.archive = {
          archived: true,
          archivedAt: formatIsoTimestamp(row.archived_at),
          archivedBy: row.archived_by_name,
          fileName: row.file_name,
          snapshotData: {
            form1: snapForm1,
            form2: snapForm2,
          },
        };
      }

      setSnapshot({
        byDisaster: nextMap,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load RDANA data.';
      setSnapshot({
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
    .channel('eoc-rdana-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'eoc_rdana_forms' },
      () => {
        void refreshEocRdanaStore();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'eoc_rdana_archives' },
      () => {
        void refreshEocRdanaStore();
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

function getSnapshot(): EocRdanaStoreSnapshot {
  return currentSnapshot;
}

function getServerSnapshot(): EocRdanaStoreSnapshot {
  return INITIAL_SNAPSHOT;
}

export async function saveEocRdanaForm(
  disasterId: string,
  formNumber: RdanaFormNumber,
  data: RdanaFormData,
  actorId?: string | null
): Promise<RdanaMutationResult> {
  if (!disasterId) {
    return { ok: false, error: 'Missing disaster ID.' };
  }

  const existing = currentSnapshot.byDisaster[disasterId];
  if (existing?.archive.archived) {
    return {
      ok: false,
      error: 'This RDANA record has been archived and cannot be edited.',
    };
  }

  const totalDisplaced =
    (Number(data.displacedInsideEc) || 0) +
    (Number(data.displacedOutsideEc) || 0);
  const totalCasualties =
    (Number(data.casualtiesDead) || 0) +
    (Number(data.casualtiesInjured) || 0) +
    (Number(data.casualtiesMissing) || 0);

  try {
    const { data: savedRow, error } = await supabase
      .from('eoc_rdana_forms')
      .upsert(
        {
          disaster_id: disasterId,
          form_number: formNumber,
          status: 'submitted',
          operation_name: data.operationName.trim(),
          disaster_type: data.disasterType,
          region: data.region,
          province: data.province,
          city_municipality: data.cityMunicipality,
          barangay: data.barangay.trim(),
          affected_families: Number(data.affectedFamilies) || 0,
          affected_persons: Number(data.affectedPersons) || 0,
          total_displaced: totalDisplaced,
          total_casualties: totalCasualties,
          submitted_by_name: data.signOffName.trim(),
          submitted_by_designation: data.signOffDesignation.trim(),
          form_data: data,
          created_by: actorId ?? null,
          updated_by: actorId ?? null,
        },
        { onConflict: 'disaster_id,form_number' }
      )
      .select('*')
      .single();

    if (error || !savedRow) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to save RDANA form.',
      };
    }

    const row = savedRow as RdanaFormDbRow;
    const prevRecord =
      currentSnapshot.byDisaster[disasterId] ?? createEmptyDisasterRdana();
    const updatedEntry: RdanaFormEntry = {
      formNumber,
      status: 'submitted',
      updatedAt: formatIsoTimestamp(row.updated_at),
      data: row.form_data,
    };

    setSnapshot({
      byDisaster: {
        ...currentSnapshot.byDisaster,
        [disasterId]:
          formNumber === 1
            ? { ...prevRecord, form1: updatedEntry }
            : { ...prevRecord, form2: updatedEntry },
      },
      error: null,
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save RDANA form.',
    };
  }
}

export async function deleteEocRdanaForm(
  disasterId: string,
  formNumber: RdanaFormNumber
): Promise<RdanaMutationResult> {
  if (!disasterId) {
    return { ok: false, error: 'Missing disaster ID.' };
  }

  const existing = currentSnapshot.byDisaster[disasterId];
  if (existing?.archive.archived) {
    return {
      ok: false,
      error: 'Archived RDANA forms cannot be deleted.',
    };
  }

  try {
    const { error } = await supabase
      .from('eoc_rdana_forms')
      .delete()
      .eq('disaster_id', disasterId)
      .eq('form_number', formNumber);

    if (error) {
      return { ok: false, error: error.message };
    }

    const prevRecord =
      currentSnapshot.byDisaster[disasterId] ?? createEmptyDisasterRdana();
    const clearedEntry: RdanaFormEntry = {
      formNumber,
      status: 'not_created',
      updatedAt: null,
      data: null,
    };

    setSnapshot({
      byDisaster: {
        ...currentSnapshot.byDisaster,
        [disasterId]:
          formNumber === 1
            ? { ...prevRecord, form1: clearedEntry }
            : { ...prevRecord, form2: clearedEntry },
      },
      error: null,
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete RDANA form.',
    };
  }
}

export async function archiveEocRdanaRecord(
  disasterId: string,
  payload: {
    archivedById?: string | null;
    archivedBy: string;
    fileName: string;
    fileSizeBytes?: number;
  }
): Promise<RdanaMutationResult> {
  if (!disasterId) {
    return { ok: false, error: 'Missing disaster ID.' };
  }

  const existing =
    currentSnapshot.byDisaster[disasterId] ?? createEmptyDisasterRdana();
  if (existing.archive.archived) {
    return { ok: false, error: 'RDANA has already been archived.' };
  }

  const formsIncluded: RdanaFormNumber[] = [];
  if (existing.form1.status === 'submitted' && existing.form1.data) {
    formsIncluded.push(1);
  }
  if (existing.form2.status === 'submitted' && existing.form2.data) {
    formsIncluded.push(2);
  }
  if (formsIncluded.length === 0) {
    return {
      ok: false,
      error: 'At least one submitted RDANA form is required before archiving.',
    };
  }

  const snapshotData = {
    form1: existing.form1,
    form2: existing.form2,
  };

  try {
    const { data, error } = await supabase
      .from('eoc_rdana_archives')
      .insert({
        disaster_id: disasterId,
        file_name: payload.fileName,
        file_size_bytes: payload.fileSizeBytes ?? 0,
        forms_included: formsIncluded,
        snapshot_data: snapshotData,
        archived_by: payload.archivedById ?? null,
        archived_by_name: payload.archivedBy,
      })
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to archive RDANA report.',
      };
    }

    const row = data as RdanaArchiveDbRow;
    setSnapshot({
      byDisaster: {
        ...currentSnapshot.byDisaster,
        [disasterId]: {
          ...existing,
          archive: {
            archived: true,
            archivedAt: formatIsoTimestamp(row.archived_at),
            archivedBy: row.archived_by_name,
            fileName: row.file_name,
            snapshotData,
          },
        },
      },
      error: null,
    });

    if (typeof window !== 'undefined') {
      try {
        if ('BroadcastChannel' in window) {
          const bc = new BroadcastChannel('pdrrmo_sync_channel');
          bc.postMessage('archives_updated');
          bc.close();
        }
        window.localStorage.setItem(
          'pdrrmo_sync_event',
          JSON.stringify({ type: 'archives_updated', at: Date.now() })
        );
      } catch {
        // Ignore broadcast errors in restricted browsing contexts
      }
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to archive RDANA report.',
    };
  }
}

export function useEocRdanaStoreState() {
  useEffect(() => {
    activeSubscribers += 1;
    startRealtimeIfNeeded();
    if (!currentSnapshot.hasLoaded) {
      void refreshEocRdanaStore();
    }
    return () => {
      activeSubscribers -= 1;
      stopRealtimeIfUnused();
    };
  }, []);

  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const refresh = useCallback(() => refreshEocRdanaStore(), []);

  return {
    byDisaster: snapshot.byDisaster,
    isLoading: snapshot.isLoading,
    hasLoaded: snapshot.hasLoaded,
    error: snapshot.error,
    refresh,
  };
}

export function useEocRdanaStore(disasterId?: string | null) {
  const { byDisaster, isLoading, hasLoaded, error, refresh } =
    useEocRdanaStoreState();
  const normalizedId = disasterId?.trim() || '';
  const record: DisasterRdanaRecord =
    (normalizedId ? byDisaster[normalizedId] : undefined) ?? EMPTY_DISASTER_RDANA;

  const saveForm = useCallback(
    (
      formNumber: RdanaFormNumber,
      data: RdanaFormData,
      actorId?: string | null
    ) => saveEocRdanaForm(normalizedId, formNumber, data, actorId),
    [normalizedId]
  );

  const deleteForm = useCallback(
    (formNumber: RdanaFormNumber) => deleteEocRdanaForm(normalizedId, formNumber),
    [normalizedId]
  );

  const archiveRecord = useCallback(
    (payload: {
      archivedById?: string | null;
      archivedBy: string;
      fileName: string;
      fileSizeBytes?: number;
    }) => archiveEocRdanaRecord(normalizedId, payload),
    [normalizedId]
  );

  return {
    form1: record.form1,
    form2: record.form2,
    archive: record.archive,
    isLoading,
    hasLoaded,
    error,
    refresh,
    saveForm,
    deleteForm,
    archiveRecord,
  };
}
