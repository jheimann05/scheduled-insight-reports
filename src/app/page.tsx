// Main dashboard: configuration form + status display + run controls
// Shows real-time status, allows config changes, and triggers manual runs

"use client";

import { useEffect, useMemo, useState } from "react";
import { PLATFORMS, DATE_RANGE_ENUMS, CADENCES, META_LEVELS, META_METRICS, TIKTOK_LEVELS, TIKTOK_METRICS } from "@/lib/validate";

type State = {
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
  latestReportId: string | null;
};

export default function Dashboard() {
  const [state, setState] = useState<State>({
    lastRunAt: null,
    nextRunAt: null,
    lastError: null,
    latestReportId: null,
  });
  const [running, setRunning] = useState(false);
  
  // Config form state
  const [platform, setPlatform] = useState<typeof PLATFORMS[number]>("tiktok");
  const [level, setLevel] = useState<string>("");
  const [dateRangeEnum, setDateRangeEnum] = useState<typeof DATE_RANGE_ENUMS[number]>("last7");
  const [cadence, setCadence] = useState<typeof CADENCES[number]>("manual");
  const [metrics, setMetrics] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const LEVELS = useMemo(() => (platform === "meta" ? META_LEVELS : TIKTOK_LEVELS), [platform]);
  const METRICS = useMemo(() => (platform === "meta" ? META_METRICS : TIKTOK_METRICS), [platform]);

  useEffect(() => {
    setLevel("");
    setMetrics([]);
  }, [platform]);

  function toggleMetric(m: string) {
    setMetrics((prev) => (prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]));
  }

  async function refresh() {
    const res = await fetch("/api/state", { cache: "no-store" });
    const json = (await res.json()) as State;
    setState(json);
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
  }, []);

  async function runNow() {
    setRunning(true);
    try {
      const res = await fetch("/api/run", { method: "POST" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({ error: "Unknown error" }));
        setErrors([{ field: "_", message: json.error || "Failed to run report. Please save configuration first." }]);
      } else {
        setErrors([]);
      }
    } catch (err: any) {
      setErrors([{ field: "_", message: err?.message || "Network error occurred." }]);
    } finally {
      setRunning(false);
      refresh();
    }
  }

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaving(true);
    setSaved(false);

    const body = { platform, level, dateRangeEnum, cadence, delivery: "link", metrics };

    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErrors(j.errors ?? [{ field: "_", message: "Failed to save." }]);
    } else {
      setSaved(true);
      refresh();
    }
    setSaving(false);
  }

  return (
    <main className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Scheduled Insight Reports</h1>

      {/* Configuration Form */}
      <div className="rounded-xl border p-4">
        <h2 className="text-lg font-medium mb-4">Configuration</h2>
        
        {errors.length > 0 && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
            {errors.map((e, i) => <div key={i}>{e.message}</div>)}
          </div>
        )}
        
        {saved && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700">
            Configuration saved and scheduler started.
          </div>
        )}

        <form onSubmit={saveConfig} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Platform</label>
            <select 
              className="w-full border rounded px-2 py-1" 
              value={platform} 
              onChange={e => setPlatform(e.target.value as any)}
            >
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Level</label>
            <select 
              className="w-full border rounded px-2 py-1" 
              value={level} 
              onChange={e => setLevel(e.target.value)}
            >
              <option value="" disabled>Select level</option>
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Date Range</label>
            <select 
              className="w-full border rounded px-2 py-1" 
              value={dateRangeEnum} 
              onChange={e => setDateRangeEnum(e.target.value as any)}
            >
              {DATE_RANGE_ENUMS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Cadence</label>
            <select 
              className="w-full border rounded px-2 py-1" 
              value={cadence} 
              onChange={e => setCadence(e.target.value as any)}
            >
              {CADENCES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="md:col-span-2 lg:col-span-4">
            <label className="block text-sm font-medium mb-2">Metrics (select at least one)</label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {METRICS.map(m => (
                <label key={m} className="flex items-center gap-2 text-sm">
                  <input 
                    type="checkbox" 
                    checked={metrics.includes(m)} 
                    onChange={() => toggleMetric(m)} 
                  />
                  {m}
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 lg:col-span-4">
            <button 
              type="submit" 
              disabled={saving} 
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      </div>

      {/* Status Dashboard */}
      <div className="rounded-xl border p-4 space-y-2">
        <h2 className="text-lg font-medium mb-2">Status</h2>
        <div>
          <span className="font-medium">Last run:</span>{" "}
          {state.lastRunAt ? new Date(state.lastRunAt).toLocaleString() : "—"}
        </div>
        <div>
          <span className="font-medium">Next run:</span>{" "}
          {state.nextRunAt ? new Date(state.nextRunAt).toLocaleString() : "—"}
        </div>
        {state.lastError && (
          <div className="text-red-600">
            <span className="font-medium">Last error:</span> {state.lastError}
          </div>
        )}

        <div className="flex flex-wrap gap-4 pt-2">
          <button
            onClick={runNow}
            disabled={running}
            className="px-3 py-1 rounded bg-black text-white disabled:opacity-60"
          >
            {running ? "Running..." : "Run Now"}
          </button>

          {state.latestReportId && (
            <a
              href={`/reports/${state.latestReportId}`}
              className="underline"
            >
              Open Latest Report
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
