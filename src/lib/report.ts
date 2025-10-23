// Report generation: fetches data from Meta/TikTok APIs, computes KPIs, generates summary
// Creates charts and saves complete report run to storage

import type { ReportConfig, DateRangeEnum, Platform } from "@/lib/validate";
import { mapDateRangeForApi } from "@/lib/validate";
import { saveRun, type ReportRun } from "@/lib/store";
import { summarizeKPIs } from "@/lib/llm";

// API config
const BASE = "https://bizdev.newform.ai";
const TOKEN = "NEWFORMCODINGCHALLENGE";

// Generate unique ID for each run
function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random()*16)|0, v = c === "x" ? r : (r&0x3)|0x8; return v.toString(16);
  });
}

// Main function: fetch data from API, compute KPIs, generate summary, save run
export async function buildAndDeliver(cfg: ReportConfig): Promise<ReportRun> {
  const startedAt = new Date();
  try {
    // Build API request
    const dateRange = mapDateRangeForApi(cfg.dateRangeEnum);
    const body = buildBody(cfg.platform, cfg.metrics, cfg.level, dateRange);
    const url = `${BASE}/sample-data/${cfg.platform}`;

    // Call API
    const res = await fetch(url, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": TOKEN
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`API ${cfg.platform} ${res.status}: ${t}`);
    }
    
    // Parse response
    const response = await res.json();
    const rows = Array.isArray(response) ? response : (response.data || []);

    // Process the data
    const kpis = deriveKPIs(rows);
    const summary = await summarizeKPIs(cfg.platform, cfg.dateRangeEnum, kpis);
    const series = buildSeries(rows, cfg.metrics.includes("spend") ? "spend" : "impressions");

    // Create successful run
    const run: ReportRun = {
      id: uuid(),
      startedAt,
      finishedAt: new Date(),
      status: "success",
      input: cfg,
      rows,
      kpis,
      summary,
      series,
      delivery: { type: "link" },
    };
    saveRun(run);
    return run;
  } catch (err: any) {
    // Save failed run
    const run: ReportRun = {
      id: uuid(),
      startedAt,
      finishedAt: new Date(),
      status: "error",
      input: cfg,
      rows: [],
      kpis: {},
      summary: "Run failed.",
      series: [],
      delivery: { type: "link" },
      error: err?.message || "Unknown error",
    };
    saveRun(run);
    return run;
  }
}

// Build request body for each platform
function buildBody(platform: Platform, metrics: string[], level: string, dateRangeEnum: string) {
  if (platform === "meta") {
    return { 
      metrics, 
      level, 
      breakdowns: ["age"],
      timeIncrement: "7",
      dateRangeEnum
    };
  } else {
    return { 
      metrics,
      dimensions: ["stat_time_day"],
      level,
      dateRangeEnum,
      reportType: "BASIC"
    };
  }
}

// Sum up metrics from rows
function deriveKPIs(rows: any[]) {
  let spend = 0, impressions = 0, clicks = 0, conversions = 0;
  
  for (const r of rows) {
    spend += Number(r.spend || 0);
    impressions += Number(r.impressions || 0);
    clicks += Number(r.clicks || 0);
    conversions += Number(r.conversions || 0);
  }
  
  const ctr = impressions > 0 ? clicks / impressions : undefined;
  const cpc = clicks > 0 ? spend / clicks : undefined;
  const convRate = clicks > 0 ? conversions / clicks : undefined;
  
  return { spend, impressions, clicks, conversions, ctr, cpc, convRate };
}

// Build chart data from rows
function buildSeries(rows: any[], metric: string) {
  const points = rows
    .map((r, i) => {
      const label = r.stat_time_day || r.date || r.day || String(i + 1);
      const value = Number(r[metric]);
      return Number.isFinite(value) ? { x: String(label), y: value } : null;
    })
    .filter(Boolean) as { x: string; y: number }[];

  return [{ name: metric, points }];
}
