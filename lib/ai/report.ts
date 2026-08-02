import type { DashboardData } from "@/lib/dashboard";

export interface AIReportResult {
  summary: string;
  tips: string[];
}

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function buildPrompt(data: DashboardData, monthLabel: string): string {
  const categoryLines =
    data.spendByCategory.map((s) => `- ${s.category}: ₹${s.total.toFixed(2)}`).join("\n") ||
    "No expenses recorded.";

  const budgetLines =
    data.budgetVsActual
      .map((b) => `- ${b.category}: spent ₹${b.spent.toFixed(2)} of ₹${b.limit.toFixed(2)} budgeted`)
      .join("\n") || "No budgets set.";

  return `You are a personal finance assistant. Given this user's spending data for ${monthLabel}, write a short natural-language summary (2-4 sentences) of their spending, then 2-3 specific, actionable savings tips based on the actual numbers.

All amounts are in Indian Rupees. Always use the ₹ symbol when referencing amounts in your response — never use $ or the word "dollars".

Total spend this month: ₹${data.totalThisMonth.toFixed(2)}

Spend by category:
${categoryLines}

Budget vs actual:
${budgetLines}

Respond with ONLY a JSON object, no markdown fences, no extra text, in this exact shape:
{"summary": "...", "tips": ["...", "...", "..."]}`;
}

function parseModelJson(raw: string): AIReportResult | null {
  const cleaned = raw.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim();
  const candidates = [cleaned, cleaned.match(/\{[\s\S]*\}/)?.[0]].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (
        typeof parsed.summary === "string" &&
        Array.isArray(parsed.tips) &&
        parsed.tips.every((t: unknown) => typeof t === "string")
      ) {
        return { summary: parsed.summary, tips: parsed.tips };
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

const FALLBACK: AIReportResult = {
  summary: "We couldn't generate an AI summary this time — your raw spending data is below.",
  tips: [],
};

/**
 * Generates a natural-language spending summary + savings tips.
 * Retries once on malformed output, then falls back rather than blocking
 * report generation — the report still saves with the raw numbers either way.
 */
export async function generateReportInsights(
  data: DashboardData,
  monthLabel: string
): Promise<AIReportResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("[AI_REPORT_ERROR] GEMINI_API_KEY is not set");
    return FALLBACK;
  }

  const basePrompt = buildPrompt(data, monthLabel);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt =
        attempt === 0 ? basePrompt : `${basePrompt}\n\nReminder: respond with ONLY the JSON object.`;

      const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 },
        }),
      });

      if (!res.ok) {
        throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
      }

      const responseData = await res.json();
      const text: string | undefined = responseData?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Gemini returned no text content");

      const parsed = parseModelJson(text);
      if (parsed) return parsed;
    } catch (err) {
      console.error("[AI_REPORT_ERROR]", `attempt ${attempt + 1}`, err);
    }
  }

  return FALLBACK;
}