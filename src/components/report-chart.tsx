// Simple line chart component: displays report data as a line chart
// Used on public report pages to visualize metrics over time

"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { Series } from "@/lib/store";

export default function ReportChart({ series }: { series: Series[] }) {
  const s = series[0];
  const data = s?.points ?? [];
  return (
    <div style={{ width: "100%", height: 320 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="x" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="y" name={s?.name ?? "metric"} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
