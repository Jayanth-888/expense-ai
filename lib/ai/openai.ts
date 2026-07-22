import OpenAI from "openai";

// Single OpenAI client instance, reused by:
// - app/api/ai/category (auto-categorize an expense from its description)
// - app/api/report        (generate the monthly natural-language summary + insights)
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
