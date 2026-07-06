# Product Polish

Automated website quality auditing. Enter any public URL and get a scored,
prioritized report — with real screenshots at three viewports and a
professional PDF — in about a minute.

**All audits are deterministic.** The engine uses Playwright, Lighthouse,
axe-core and Cheerio. No AI model or AI API is ever called at runtime.

## Features

- **33 audit rules** across 9 categories: Performance, Accessibility, UX,
  Navigation, Forms, Responsive Design, Visual Consistency, Trust, Content
- Weighted 0–100 scoring per category and overall, with a launch-readiness verdict
- Interactive report: score gauge, category charts, prioritized findings with
  evidence, launch checklist, desktop/tablet/mobile screenshots
- Consulting-grade PDF export (`@react-pdf/renderer`)
- Audit history dashboard backed by Supabase
- Screenshots auto-deleted after 30 days (configurable in Settings)
- Checks that cannot be verified reliably report **"Not Yet Supported"** —
  results are never fabricated

## Stack

Next.js 15 (App Router, Server Actions) · React 19 · TypeScript (strict) ·
Tailwind CSS v4 · shadcn/ui · Recharts · Playwright · Lighthouse · axe-core ·
Cheerio · Supabase (Postgres + Storage) · @react-pdf/renderer

## Getting started

```bash
npm install
npx playwright install chromium
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm run dev
```

The database schema lives in `supabase/migrations` (tables `pp_audits`,
`pp_reports`, `pp_screenshots`, `pp_settings` plus the public `pp_screenshots`
storage bucket). Apply it to your Supabase project before first run.

### Useful scripts

```bash
npx tsx scripts/smoke.ts https://example.com   # run the audit engine standalone
npx tsc --noEmit                               # typecheck
npm run build && npm start                     # production build + serve
```

## Architecture

```
src/lib/audit/
  engine.ts          orchestrator: collect → execute rules → score (90s budget)
  collectors/        Playwright (page, screenshots, axe, keyboard), Lighthouse, links
  rules/             one module per rule; register new rules in rules/index.ts
  executor.ts        runs rules; a throwing rule becomes an `error` result
  scoring.ts         severity-weighted category scores, weighted overall score
  runner.ts          background job + Supabase persistence + screenshot upload
  cleanup.ts         30-day screenshot retention
src/app/             landing, dashboard, audits/[id] (progress + report), settings
src/app/api/audits/  POST start · GET [id] poll · GET [id]/pdf download
src/lib/pdf/         PDF document (pure @react-pdf/renderer layout)
```

**Adding an audit rule** = create one file under `src/lib/audit/rules/<category>/`
exporting a `rule: AuditRule`, then list it in `rules/index.ts`. Rules are pure
functions over the collected `AuditContext` — no page access, fully testable.

### Notes

- Audits run inside the Next.js Node server; the host must allow launching
  headless Chromium (a standard Node server, container, or VM — Playwright
  does not run on serverless functions).
- Failure modes handled gracefully: invalid/private URLs, offline sites, DNS
  errors, robots/CSP blocking, Playwright or Lighthouse crashes, and the hard
  90-second audit budget (partial results are labelled, never invented).
- This MVP is intentionally single-user: no auth, billing, or teams.
