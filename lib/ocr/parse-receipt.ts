export interface ParsedReceipt {
  amount: number | null;
  date: string | null; // ISO 8601 (yyyy-mm-dd), null if not confidently found
  merchant: string | null;
  rawText: string;
}

// Matches "$12.34", "12.34", "USD 12.34", "TOTAL: 12.34" etc.
const AMOUNT_LINE_RE = /(total|amount due|balance due|amount)[^\d$]{0,10}\$?\s?(\d+[.,]\d{2})/i;
const ANY_CURRENCY_RE = /\$\s?(\d{1,5}[.,]\d{2})/g;

// Common receipt date formats: 12/31/2024, 12-31-24, 2024-12-31, Dec 31 2024
const DATE_PATTERNS: { re: RegExp; parse: (m: RegExpMatchArray) => Date | null }[] = [
  {
    re: /\b(\d{4})-(\d{2})-(\d{2})\b/,
    parse: (m) => new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])),
  },
  {
    re: /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/,
    parse: (m) => {
      const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
      return new Date(year, Number(m[1]) - 1, Number(m[2]));
    },
  },
  {
    re: /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i,
    parse: (m) => new Date(`${m[1]} ${m[2]}, ${m[3]}`),
  },
];

function extractAmount(text: string): number | null {
  const labeled = text.match(AMOUNT_LINE_RE);
  if (labeled) return parseFloat(labeled[2].replace(",", "."));

  // Fall back to the largest $-prefixed number on the receipt —
  // usually the total is the biggest line-item on the page.
  const all = [...text.matchAll(ANY_CURRENCY_RE)].map((m) =>
    parseFloat(m[1].replace(",", "."))
  );
  if (all.length === 0) return null;
  return Math.max(...all);
}

function extractDate(text: string): string | null {
  for (const { re, parse } of DATE_PATTERNS) {
    const match = text.match(re);
    if (match) {
      const d = parse(match);
      if (d && !isNaN(d.getTime())) {
        return d.toISOString().slice(0, 10);
      }
    }
  }
  return null;
}

function extractMerchant(text: string): string | null {
  // Heuristic: the merchant name is almost always one of the first
  // non-empty lines, before any address/phone/date noise appears.
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines.slice(0, 5)) {
    const looksLikeNoise =
      /^\d+[\d\s\-()]*$/.test(line) || // phone numbers / pure digits
      /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(line) || // dates
      /^(street|st\.|ave|road|rd\.|blvd)/i.test(line);
    if (!looksLikeNoise && line.length >= 3 && line.length <= 40) {
      return line;
    }
  }
  return null;
}

export function parseReceiptText(rawText: string): ParsedReceipt {
  return {
    amount: extractAmount(rawText),
    date: extractDate(rawText),
    merchant: extractMerchant(rawText),
    rawText,
  };
}