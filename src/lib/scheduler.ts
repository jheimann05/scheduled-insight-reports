// Simple scheduler: runs reports on schedule (hourly/daily) or manually
// Updates dashboard state with next run time and prevents overlapping runs

import type { ReportConfig, Cadence } from "./validate";
import { patchState } from "./store";

// Use globalThis to persist across hot reloads
const globalScheduler = globalThis as any;
if (!globalScheduler._scheduler) {
  globalScheduler._scheduler = {
    timer: null,
    running: false
  };
}

type Runner = (cfg: ReportConfig) => Promise<unknown>;

// Convert cadence to milliseconds
function cadenceToMs(c: Cadence | "manual"): number | null {
  switch (c) {
    case "hourly":   return 60 * 60 * 1000;
    case "every12h": return 12 * 60 * 60 * 1000;
    case "daily":    return 24 * 60 * 60 * 1000;
    case "manual":
    default:         return null;
  }
}

// Run report immediately
export async function runNow(runFn: Runner, cfg: ReportConfig) {
  if (globalScheduler._scheduler.running) return;
  globalScheduler._scheduler.running = true;
  try {
    await runFn(cfg);
  } finally {
    globalScheduler._scheduler.running = false;
  }
}

// Start scheduler with given cadence
export function startScheduler(runFn: Runner, cfg: ReportConfig, cadence: Cadence | "manual") {
  stopScheduler();

  const ms = cadenceToMs(cadence);
  if (!ms) {
    patchState({ nextRunAt: undefined });
    return;
  }

  patchState({ nextRunAt: new Date(Date.now() + ms) });

  globalScheduler._scheduler.timer = setInterval(async () => {
    if (globalScheduler._scheduler.running) return;
    await runNow(runFn, cfg);
    patchState({ nextRunAt: new Date(Date.now() + ms) });
  }, ms);
}

// Stop scheduler
export function stopScheduler() {
  if (globalScheduler._scheduler.timer) {
    clearInterval(globalScheduler._scheduler.timer);
    globalScheduler._scheduler.timer = null;
  }
}
