'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  DEFAULT_ICS_TEMPLATE,
  cloneIcsChart,
  type IcsChartData,
} from '@/app/eoc-management/_components/ics-types';
import {
  INITIAL_EOC_RECORDS,
  formatEocDateTime,
  getCurrentLocalDateInput,
  getCurrentLocalTimeInput,
  type EocRecord,
} from '@/app/eoc-management/_components/types';

const STORAGE_KEY = 'pdrrmo_eoc_ics_store_v1';

export interface EocIcsStoreState {
  defaultIcsTemplate: IcsChartData;
  records: EocRecord[];
}

function buildInitialStoreState(): EocIcsStoreState {
  return {
    defaultIcsTemplate: cloneIcsChart(DEFAULT_ICS_TEMPLATE),
    records: INITIAL_EOC_RECORDS.map((r) => ({
      ...r,
      icsChart: cloneIcsChart(DEFAULT_ICS_TEMPLATE),
    })),
  };
}

const SERVER_SNAPSHOT: EocIcsStoreState = buildInitialStoreState();
let currentState: EocIcsStoreState = buildInitialStoreState();
let hasHydratedFromStorage = false;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function persistState(state: EocIcsStoreState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function parsePersistedState(raw: string | null): EocIcsStoreState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<EocIcsStoreState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.defaultIcsTemplate ||
      !Array.isArray(parsed.records)
    ) {
      return null;
    }

    const safeDefault = cloneIcsChart(parsed.defaultIcsTemplate);
    const safeRecords: EocRecord[] = parsed.records.map((rec) => ({
      ...rec,
      // Guarantee every disaster has its own independent deep-copied ICS tree
      icsChart: rec.icsChart ? cloneIcsChart(rec.icsChart) : cloneIcsChart(safeDefault),
    }));

    return {
      defaultIcsTemplate: safeDefault,
      records: safeRecords,
    };
  } catch {
    return null;
  }
}

function hydrateFromStorageOnce() {
  if (hasHydratedFromStorage || typeof window === 'undefined') return;
  hasHydratedFromStorage = true;

  const restored = parsePersistedState(window.localStorage.getItem(STORAGE_KEY));
  if (restored) {
    currentState = restored;
    emitChange();
  } else {
    persistState(currentState);
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): EocIcsStoreState {
  return currentState;
}

function getServerSnapshot(): EocIcsStoreState {
  return SERVER_SNAPSHOT;
}

function setStoreState(next: EocIcsStoreState) {
  currentState = next;
  persistState(next);
  emitChange();
}

/**
 * Creates a new disaster record by deep-copying the current Default ICS Template
 * into an independent `icsChart` owned strictly by this disaster.
 */
export function addEocDisasterWithClonedIcs(
  recordInput: Omit<EocRecord, 'icsChart'>
): EocRecord {
  hydrateFromStorageOnce();
  const independentIcsCopy = cloneIcsChart(currentState.defaultIcsTemplate);
  const createdRecord: EocRecord = {
    ...recordInput,
    icsChart: independentIcsCopy,
  };
  setStoreState({
    defaultIcsTemplate: currentState.defaultIcsTemplate,
    records: [createdRecord, ...currentState.records],
  });
  return createdRecord;
}

/**
 * Updates ONLY the master Default ICS Template.
 * Existing disasters retain their own independent ICS instances untouched.
 */
export function updateDefaultIcsChart(
  updater: (prev: IcsChartData) => IcsChartData
) {
  hydrateFromStorageOnce();
  const updatedTemplate = cloneIcsChart(updater(currentState.defaultIcsTemplate));
  setStoreState({
    defaultIcsTemplate: updatedTemplate,
    records: currentState.records,
  });
}

/**
 * Updates ONLY a specific disaster's ICS instance.
 * Leaves `defaultIcsTemplate` and all other disasters completely unchanged.
 */
export function updateDisasterIcsChart(
  disasterId: string,
  updater: (prev: IcsChartData) => IcsChartData
) {
  hydrateFromStorageOnce();
  const nowStr = formatEocDateTime(
    getCurrentLocalDateInput(),
    getCurrentLocalTimeInput()
  );

  const nextRecords = currentState.records.map((rec) => {
    if (rec.id !== disasterId) return rec;
    const baseChart = rec.icsChart
      ? cloneIcsChart(rec.icsChart)
      : cloneIcsChart(currentState.defaultIcsTemplate);
    const updatedChart = cloneIcsChart(updater(baseChart));
    return {
      ...rec,
      updatedAt: nowStr,
      icsChart: updatedChart,
    };
  });

  setStoreState({
    defaultIcsTemplate: currentState.defaultIcsTemplate,
    records: nextRecords,
  });
}

export function deleteEocDisasterRecord(disasterId: string) {
  hydrateFromStorageOnce();
  setStoreState({
    defaultIcsTemplate: currentState.defaultIcsTemplate,
    records: currentState.records.filter((r) => r.id !== disasterId),
  });
}

export function useEocIcsStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    hydrateFromStorageOnce();

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const restored = parsePersistedState(e.newValue);
      if (restored) {
        currentState = restored;
        emitChange();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addDisaster = useCallback(
    (recordInput: Omit<EocRecord, 'icsChart'>) =>
      addEocDisasterWithClonedIcs(recordInput),
    []
  );

  const updateDefaultIcs = useCallback(
    (updater: (prev: IcsChartData) => IcsChartData) =>
      updateDefaultIcsChart(updater),
    []
  );

  const updateDisasterIcs = useCallback(
    (disasterId: string, updater: (prev: IcsChartData) => IcsChartData) =>
      updateDisasterIcsChart(disasterId, updater),
    []
  );

  const deleteDisaster = useCallback(
    (disasterId: string) => deleteEocDisasterRecord(disasterId),
    []
  );

  return {
    defaultIcsTemplate: state.defaultIcsTemplate,
    records: state.records,
    addDisaster,
    updateDefaultIcs,
    updateDisasterIcs,
    deleteDisaster,
  };
}
