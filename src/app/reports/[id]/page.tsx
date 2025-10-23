// Public report page: displays completed report with summary, chart, and raw data
// Accessible via shareable links like /reports/abc123

import { notFound } from "next/navigation";
import { getRun } from "@/lib/store";
import Link from "next/link";
import ReportChart from "@/components/report-chart";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = getRun(id);
  if (!run) return notFound();
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Report — {run.input.platform} · {run.input.level} · {run.input.dateRangeEnum}</h1>
        <Link href="/" className="underline">Dashboard</Link>
      </div>
      <p className="text-sm text-muted-foreground">
        Ran at {run.finishedAt.toLocaleString()} — status: {run.status}
      </p>
      <div className="rounded-xl border p-4">
        <h2 className="font-medium mb-2">Summary</h2>
        <p>{run.summary}</p>
      </div>
      <div className="rounded-xl border p-4">
        <h2 className="font-medium mb-2">Chart</h2>
        <ReportChart series={run.series} />
      </div>
      <div className="rounded-xl border p-4 overflow-auto">
        <h2 className="font-medium mb-2">Rows (first 10)</h2>
        <pre className="text-xs">{JSON.stringify(run.rows.slice(0, 10), null, 2)}</pre>
      </div>
    </div>
  );
}
