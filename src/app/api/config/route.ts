// Save config and start scheduler: validates form data and starts report generation
// Called when user submits configuration form on dashboard

import { NextRequest, NextResponse } from "next/server";
import { validateReportConfig } from "@/lib/validate";
import { setConfig, patchState } from "@/lib/store";
import { startScheduler, stopScheduler } from "@/lib/scheduler";
import { buildAndDeliver } from "@/lib/report";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = validateReportConfig(body);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 400 });

    const cfg = result.data;
    setConfig(cfg);
    patchState({ lastError: undefined });

    stopScheduler();
    startScheduler(buildAndDeliver, cfg, cfg.cadence);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Config error" }, { status: 500 });
  }
}
