// LLM summary: generates AI text summaries of report KPIs
// Falls back to simple text if no OpenAI key or API fails

import type { KPIs } from "./store";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Generate AI summary or fallback text
export async function summarizeKPIs(platform: string, dateRange: string, kpis: KPIs): Promise<string> {
  if (!OPENAI_API_KEY) {
    return fallback(platform, dateRange, kpis);
  }

  try {
    const body = {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Be concise. 1–2 sentences. Mention spend, CTR, conversions; if zero conversions, suggest one action." },
        { role: "user", content: JSON.stringify({ platform, dateRange, kpis }) },
      ],
      temperature: 0.2,
      max_tokens: 120,
    };

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_API_KEY}` },
      body: JSON.stringify(body),
    });

    if (!res.ok) return fallback(platform, dateRange, kpis);
    const json = await res.json();
    return json?.choices?.[0]?.message?.content?.trim() || fallback(platform, dateRange, kpis);
  } catch {
    return fallback(platform, dateRange, kpis);
  }
}

// Simple fallback summary
function fallback(platform: string, dateRange: string, kpis: KPIs) {
  const pct = (n?: number) => (n == null ? "-" : `${(n * 100).toFixed(2)}%`);
  const cur = (n?: number) => (n == null ? "-" : `$${n.toFixed(2)}`);
  const fmt = (n?: number) => (n == null ? "-" : String(Math.round(n)));
  return `Platform ${platform}, ${dateRange}. Spend ${cur(kpis.spend)}, CTR ${pct(kpis.ctr)}, Conversions ${fmt(kpis.conversions)}.`;
}
