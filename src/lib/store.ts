// In-memory storage: holds saved config, dashboard state, and completed report runs
// Provides single source of truth for the app's data (resets on server restart)

import type { ReportConfig } from "./validate";

// Data types
export type KPIs = {
  spend?: number;
  impressions?: number;
  clicks?: number;
  conversions?: number;
  ctr?: number;
  cpc?: number;
  convRate?: number;
};

export type ChartPoint = { x: string; y: number };
export type Series = { name: string; points: ChartPoint[] };

export type ReportRun = {
  id: string;
  startedAt: Date;
  finishedAt: Date;
  status: "success" | "error";
  input: ReportConfig;
  rows: any[];
  kpis: KPIs;
  summary: string;
  series: Series[];
  delivery: { type: "link" };
  error?: string;
};

export type ReportState = {
  lastRunAt?: Date;
  nextRunAt?: Date;
  lastError?: string;
  latestReportId?: string;
};

// Use globalThis to persist across hot reloads in development
const globalStore = globalThis as any;
if (!globalStore._reportStore) {
  globalStore._reportStore = {
    config: null,
    state: {},
    runs: new Map<string, ReportRun>()
  };
}

// Config functions
export function getConfig(): ReportConfig | null {
  return globalStore._reportStore.config;
}

export function setConfig(cfg: ReportConfig): void {
  globalStore._reportStore.config = cfg;
}

// State functions
export function getState(): ReportState {
  return globalStore._reportStore.state;
}

export function patchState(p: Partial<ReportState>): void {
  globalStore._reportStore.state = { ...globalStore._reportStore.state, ...p };
}

// Run functions
export function saveRun(run: ReportRun): string {
  globalStore._reportStore.runs.set(run.id, run);
  globalStore._reportStore.state = {
    ...globalStore._reportStore.state,
    lastRunAt: run.finishedAt,
    lastError: run.status === "error" ? (run.error || "Unknown error") : undefined,
    latestReportId: run.id,
  };
  return run.id;
}

export function getRun(id: string): ReportRun | undefined {
  return globalStore._reportStore.runs.get(id);
}

export function getLatestRunId(): string | undefined {
  return globalStore._reportStore.state.latestReportId;
}
