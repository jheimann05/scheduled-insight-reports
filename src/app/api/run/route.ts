// Run report immediately: triggers one report generation right now
// Called when user clicks "Run Now" button on dashboard

import { NextResponse } from "next/server";
import { getConfig, getLatestRunId } from "@/lib/store";
import { runNow } from "@/lib/scheduler";
import { buildAndDeliver } from "@/lib/report";

export async function POST() {
  try {
    const cfg = getConfig();
    if (!cfg) {
      return NextResponse.json({ error: "No config saved yet. Please save your configuration first." }, { status: 400 });
    }
    
    await runNow(buildAndDeliver, cfg);
    return NextResponse.json({ ok: true, latestReportId: getLatestRunId() || null });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to run report" }, { status: 500 });
  }
}
