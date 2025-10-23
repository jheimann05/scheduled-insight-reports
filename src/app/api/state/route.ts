// Get dashboard state: returns last run time, next run time, errors, latest report ID
// Called by dashboard every 2 seconds to show real-time status

import { NextResponse } from "next/server";
import { getState } from "@/lib/store";

export async function GET() {
  const s = getState();
  return NextResponse.json({
    lastRunAt: s.lastRunAt ? s.lastRunAt.toISOString() : null,
    nextRunAt: s.nextRunAt ? s.nextRunAt.toISOString() : null,
    lastError: s.lastError ?? null,
    latestReportId: s.latestReportId ?? null,
  });
}
