import { CATEGORIES, type CategoryValue } from "@/lib/categories";

export interface CategorySuggestion {
  category: CategoryValue;
  confidence: number; // 0–1
}

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `You are an expense categorization engine for a personal finance app.
Given a merchant/description and an amount, classify the expense into exactly ONE of these categories:
${CATEGORIES.join(", ")}

Rules:
- Respond with ONLY a single JSON object — no markdown fences, no explanation, no extra text.
- The JSON must have exactly two keys: "category" (one of the values above, exact spelling) and "confidence" (a number between 0 and 1).
- If unsure, choose the closest fit and lower the confidence rather than refusing.

Example response:
{"category":"FOOD","confidence":0.93}`;

function buildUserPrompt(description: string, amount?: number): string {
  const amountPart = typeof amount === "number" ? ` Amount: ${amount}.` : "";
  return `Description: ${description}.${amountPart}`;
}

function parseModelJson(raw: string): CategorySuggestion | null {
  // Strip markdown fences the model sometimes adds despite instructions not to.
  const cleaned = raw.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim();

  const candidates = [cleaned, cleaned.match(/\{[\s\S]*\}/)?.[0]].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (
        typeof parsed.category === "string" &&
        (CATEGORIES as readonly string[]).includes(parsed.category) &&
        typeof parsed.confidence === "number"
      ) {
        return {
          category: parsed.category as CategoryValue,
          confidence: Math.max(0, Math.min(1, parsed.confidence)),
        };
      }
    } catch {
      // try the next candidate
    }
  }
  return null;
}

const FALLBACK: CategorySuggestion = { category: "OTHER", confidence: 0 };

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0 },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gemini API error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned no text content");
  }
  return text;
}

/**
 * Classifies an expense into one of the app's fixed categories using
 * Gemini's free tier. Retries once on a malformed response, then falls
 * back to OTHER — this must never throw or block expense creation.
 */
export async function categorizeExpense(
  description: string,
  amount?: number
): Promise<CategorySuggestion> {
  const basePrompt = `${SYSTEM_PROMPT}\n\n${buildUserPrompt(description, amount)}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt =
        attempt === 0
          ? basePrompt
          : `${basePrompt}\n\nReminder: respond with ONLY the JSON object, nothing else.`;

      const raw = await callGemini(prompt);
      const parsed = parseModelJson(raw);
      if (parsed) return parsed;
    } catch (err) {
      console.error("[AI_CATEGORY_ERROR]", `attempt ${attempt + 1}`, err);
    }
  }

  return FALLBACK;
}