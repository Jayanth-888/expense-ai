# ExpenseAI

AI-powered smart expense tracker — final year CS project. Built incrementally
over 6 weeks; this commit is the **Week 0 scaffold** only (no features yet).

## Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, React Hook Form, Zod, Recharts
- **Backend**: Next.js Route Handlers, Prisma ORM, PostgreSQL (Neon), Auth.js v5 (Google OAuth), Upstash Redis
- **AI**: OpenAI API (categorization + monthly insights)
- **OCR**: Tesseract.js (in-process, free — no API key needed)
- **File storage**: Cloudinary
- **Deployment**: Vercel

## Getting started

```bash
npm install
cp .env.example .env      # fill in real values (see below)
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Open http://localhost:3000.

## Environment variables

See `.env.example` for the full list and where each one comes from
(Neon, Google Cloud Console, OpenAI, Cloudinary, Upstash). Nothing has a
working default — the app won't build a session or hit the DB until these
are filled in.

## Project structure

```
app/
  api/              Route Handlers — the backend. One folder per resource.
  (auth)/           Route group: /login (no auth required)
  (dashboard)/      Route group: /dashboard, /expenses, /budgets, /reports
  layout.tsx        Root layout, fonts, metadata
  page.tsx          Temporary placeholder landing page
components/
  ui/               shadcn/ui primitives (Button, Card, Input, Label, ...)
  expense/          Expense-specific components (Week 1)
  dashboard/        Dashboard charts/widgets (Week 2)
  budget/           Budget components (Week 2)
  layout/           Shell/nav components (Week 1)
lib/
  prisma.ts         Prisma client singleton
  auth.ts           Auth.js config (Google OAuth + Prisma adapter)
  utils.ts          cn() class-merging helper
  redis.ts          Upstash Redis client
  cloudinary.ts      Cloudinary SDK config
  ai/openai.ts      OpenAI client
  validations/      Zod schemas (Week 1+)
prisma/
  schema.prisma     Data model
types/
  next-auth.d.ts    Session type augmentation
```

## Notes on this scaffold

- **Prisma**: pinned to v6 (stable) rather than the newly-released v7, since
  v7 needs an extra `prisma.config.ts` and has less community/tutorial
  coverage right now — safer for a project you'll be debugging solo.
- **shadcn/ui**: the CLI (`npx shadcn add ...`) talks to `ui.shadcn.com`,
  which wasn't reachable from the sandbox this was built in, so the base
  components (`button`, `card`, `input`, `label`) were hand-written to match
  the CLI's standard output exactly. `npx shadcn add <component>` will work
  normally for you locally to add more (e.g. `dialog`, `select`, `form`,
  `table`) — `@radix-ui/react-dialog`, `-select`, and `-dropdown-menu` are
  already installed for when you do.
- **API routes**: every endpoint from the spec exists as a file and returns
  `501 Not Implemented` with a comment on which week fills it in. This was
  intentional — no feature logic yet, per the plan.
