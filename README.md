# ExpenseAI

AI-powered expense tracker — final year CS project. Scan a receipt, get it
auto-categorized by AI, track spend against monthly budgets, and get an
AI-generated spending summary with a downloadable PDF report.

## Features

- **Auth** — Google OAuth + email/password (Auth.js v5)
- **Expenses** — full CRUD, paginated list
- **Receipt scanning** — drag-and-drop upload → Cloudinary → OCR (Tesseract.js,
  or Google Vision if configured) → auto-fills amount/date/merchant → user
  confirms before saving
- **AI categorization** — Gemini classifies each expense into a category,
  editable by the user; results cached in Redis, rate-limited per user
- **Budgets** — set a monthly limit per category
- **Dashboard** — spend-by-category pie chart, 6-month trend bar chart,
  budget-vs-actual progress bars with over/near-budget alerts (toast +
  visual)
- **AI monthly reports** — Gemini-generated natural-language summary +
  savings tips, exported as a downloadable PDF, with report history
- **Dark mode**

## Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4,
  shadcn/ui, React Hook Form, Zod, Recharts, next-themes, sonner
- **Backend**: Next.js Route Handlers, Prisma ORM, PostgreSQL (Neon),
  Auth.js v5 (Google OAuth + Credentials), Upstash Redis
- **AI**: Google Gemini (`gemini-3.5-flash-lite`) — categorization + report
  insights. Free tier, no billing required.
- **OCR**: Tesseract.js by default (in-process, free); Google Vision
  supported as an optional swap-in if credentials are set
- **File storage**: Cloudinary (receipt images + report PDFs)
- **PDF generation**: `@react-pdf/renderer`
- **Deployment**: Vercel

## Getting started

```bash
npm install
cp .env.example .env      # fill in real values — see below
npx prisma generate
npx prisma migrate dev
npm run dev
```

Open http://localhost:3000.

## Environment variables

| Variable | Required | Where to get it |
|---|---|---|
| `DATABASE_URL` | Yes | Neon dashboard → connection string |
| `AUTH_SECRET` | Yes | `npx auth secret` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Yes | Google Cloud Console → OAuth client |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Yes | Cloudinary dashboard → API Keys |
| `GEMINI_API_KEY` | Yes | [Google AI Studio](https://aistudio.google.com/apikey) — free, no billing |
| `GOOGLE_APPLICATION_CREDENTIALS` | No | Only if swapping OCR to Google Vision. Leave blank to use Tesseract.js. |
| `UPSTASH_REDIS_REST_URL` / `_REST_TOKEN` | Yes | Upstash console → your Redis database |

## Project structure

```
app/
  api/
    auth/           Auth.js handlers + credentials signup
    expense/        Expense CRUD (paginated GET, POST, PATCH, DELETE)
    upload/         Receipt upload -> Cloudinary
    ocr/            Receipt OCR -> extracted fields
    ai/category/    AI category suggestion (Gemini + Redis cache)
    budget/         Budget CRUD (scoped to current month)
    dashboard/      Aggregation endpoint powering the charts
    report/         AI report generation + PDF export
  (auth)/           /login, /signup
  (dashboard)/      /dashboard, /budgets, /reports — protected by middleware.ts
components/
  ui/               shadcn/ui primitives
  expense/          Expense table, form dialog, receipt upload
  budget/           Budget form, list, manager
  dashboard/        Charts (pie, bar, budget progress)
  report/           Report list + PDF layout
  providers/        Auth + theme providers
  layout/           Nav, sign-out, theme toggle
lib/
  prisma.ts         Prisma client singleton
  auth.ts           Auth.js config
  redis.ts          Upstash Redis client
  cloudinary.ts     Image + PDF upload helpers
  dashboard.ts      Shared aggregation logic (spend/category, budget vs actual, trend)
  ai/gemini.ts      Expense categorization
  ai/report.ts      Monthly summary + savings tips
  ai/rate-limit.ts  Per-user rate limiting for AI calls
  ocr/              Tesseract/Vision OCR + receipt text parsing
  validations/      Zod schemas
prisma/
  schema.prisma     Data model (User, Expense, Budget, AIReport, ...)
```

## Notes for future-me

- **Gemini model names change often.** If categorization or report
  generation 404s on a model name, update `GEMINI_MODEL` in
  `lib/ai/gemini.ts` and `lib/ai/report.ts` — check current names at
  https://ai.google.dev/gemini-api/docs/models.
- **Budgets are per calendar month** (schema has `month`/`year` fields) —
  they don't carry over automatically. Each new month starts with no
  budgets set until re-added.
- **Vercel deployment**: OCR and PDF generation both run server-side and
  can take several seconds — check function timeout limits on your plan
  before deploying, and set `maxDuration` on `app/api/ocr/route.ts` /
  `app/api/report/route.tsx` if needed.