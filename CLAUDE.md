# CLAUDE.md — Maintenance Guide for Product Polish

Instructions for an AI coding assistant maintaining this repository. Read
ARCHITECTURE.md for the reasoning behind the design; this file tells you how
to work on the code safely.

## What this app is

A single-user website quality auditor. A user submits a public URL; a
background job inside the Next.js server loads the page with Playwright, runs
Lighthouse and axe-core, evaluates 33 deterministic rules, stores a scored
report in Supabase, and serves an interactive report page plus a PDF download.

**Hard constraint: no AI at runtime.** Never add an LLM/AI API call to any
runtime path. Every audit result must be reproducible from the page content
and the rule code. Checks that cannot be verified reliably must return status
`not_supported` — never guess or fabricate a verdict.

## Stack and versions

- Next.js **15.5.20** (App Router, webpack dev — Turbopack was not enabled), React **19.1.0**, TypeScript strict
- Tailwind CSS **v4** (CSS-first config via `@theme` in `globals.css`; there is no `tailwind.config.*`)
- shadcn/ui ("nova" preset, radix base) — components in `src/components/ui/`
- Playwright **1.61** (Chromium only), Lighthouse **12.8** (ESM-only), axe-core **4.12**, Cheerio **1.2**
- @supabase/supabase-js **2.x**, @react-pdf/renderer **4.5**, Recharts **3.9**, lucide-react
- `tsx` (dev) for running standalone TS scripts

## Commands

```bash
npm run dev                                   # dev server on :3000
npm run build && npm start                    # production build + serve
npm run lint                                  # eslint (flat config, eslint 9)
npx tsc --noEmit                              # typecheck (no npm script exists for this)
npx playwright install chromium               # required once per machine
npx tsx scripts/smoke.ts https://example.com  # run audit engine standalone, no Next/no DB writes
npx tsx scripts/ui-shots.ts [auditId]         # screenshot the app's own pages (dev server must be running)
```

There is no test suite. Verification is done via `scripts/smoke.ts` (engine
in isolation) and by running a real audit through the HTTP API. If you add
tests, test rules as pure functions against a hand-built `AuditContext`.

## Environment variables

Defined in `.env.local` (real values present locally; template in `.env.example`):

| Variable | Used in | Notes |
|---|---|---|
| `SUPABASE_URL` | `src/lib/db.ts` (`getDb()`) | Project URL. Server-only — deliberately **not** `NEXT_PUBLIC_`. |
| `SUPABASE_ANON_KEY` | `src/lib/db.ts` (`getDb()`) | Legacy anon JWT key. All DB/storage access goes through the server; the key never reaches the browser. |

## Database (Supabase)

Schema source of truth: `supabase/migrations/0001_init.sql` (already applied
to the live project). This app shares a Supabase project with other apps —
**every object it owns is prefixed `pp_`; never touch non-`pp_` tables**
(`BT_*`, `aiw_*`, `aik_*` belong to other apps).

- `pp_audits` — one row per audit; doubles as the job-status record
  (`status`, `current_step`, `progress` are polled by the UI). Maps to
  `AuditRow` in `src/lib/db.ts`.
- `pp_reports` — full `RuleResult[]` JSON in `results`; `metadata` holds
  `ReportMetadata & { verdict }`. Maps to `ReportRow`.
- `pp_screenshots` — one row per device screenshot; `storage_path` points
  into the public storage bucket `pp_screenshots`. Maps to `ScreenshotRow`.
- `pp_settings` — single row keyed `"app"` holding `AppSettings` JSON.

RLS is enabled with permissive `anon` policies on all four tables and the
bucket (this MVP has no auth — see ARCHITECTURE.md). Schema changes: write a
new numbered file in `supabase/migrations/` and apply it manually; there is
no migration runner wired up.

## Repository map

```
src/lib/audit/            THE ENGINE — pure of Next.js, runnable via tsx
  types.ts                all domain types (AuditContext, RuleResult, AuditRule, …)
  validate.ts             URL validation; rejects private/loopback hosts
  engine.ts               orchestrator + 90s budget (AUDIT_BUDGET_MS)
  executor.ts             runs rules; converts throws into `error` results
  scoring.ts              CATEGORY_WEIGHTS, severity weights, verdict derivation
  collectors/browser.ts   Playwright: load, network, console, axe, keyboard, 3 screenshots
  collectors/lighthouse.ts spawns its own Chromium w/ debug port, dynamic-imports lighthouse
  collectors/links.ts     samples ≤20 internal links, HEAD w/ GET fallback
  rules/<category>/*.ts   one rule per file; registered in rules/index.ts
  rules/define.ts         defineRule + outcome helpers (passed/failed/partial/…)
  rules/axe-helpers.ts    shared axe-violation → outcome mapping
  runner.ts               background job: persists progress/report/screenshots (imports server-only)
  cleanup.ts              30-day screenshot retention, throttled to 1/hour per process
  logger.ts               console logger with [product-polish] prefix
src/lib/db.ts             Supabase client + all queries + row types + AppSettings
src/lib/pdf/report-pdf.tsx  PDF document (pure @react-pdf/renderer layout, no chart lib)
src/lib/score.ts          client-safe score→color/grade/verdict-style helpers
src/app/                  pages: / (landing), /dashboard, /audits/[id], /settings
src/app/api/audits/       POST start · [id] GET poll · [id]/pdf GET download
src/components/           audit-form, progress-view, layout/sidebar, report/*
scripts/                  smoke.ts, ui-shots.ts (+ out/ artifacts; safe to delete)
```

## Configuration files

- `next.config.ts` — `serverExternalPackages: ["playwright","lighthouse","axe-core"]`
  keeps the audit tooling unbundled (Playwright resolves browser binaries from
  node_modules; Lighthouse is ESM-only). Also whitelists `*.supabase.co`
  storage paths for `next/image`. **Removing an entry here breaks audits in
  the compiled build even if dev appears to work.**
- `src/app/globals.css` — the entire theme: Tailwind v4 `@theme inline`
  mapping, teal primary, dark-slate sidebar tokens, and the validated status
  palette (`--score-good/-warn/-bad/-accent`). Chart and badge colors read
  these variables.
- `components.json` — shadcn CLI config (new-york-ish nova preset). Used only
  when running `npx shadcn add`.
- `eslint.config.mjs` — Next flat config; one inline disable exists in
  `report-pdf.tsx` for `jsx-a11y/alt-text` (react-pdf `Image` is not a DOM img).

## Architecture and data flow (short version)

```
AuditForm (client) → POST /api/audits
  → validateUrl → createAudit row → startAudit() fires a floating promise
     (runner.ts, tracked in globalThis.__ppRunningAudits) and returns 201 {id}
ProgressView polls GET /api/audits/[id] (reads pp_audits row) every 1.2s,
  then router.refresh() when terminal
runner.executeAuditJob:
  runAuditEngine(url, onProgress)         ← engine.ts
    ├─ lighthouse collector (parallel, own Chromium via CDP port)
    ├─ browser collector (Playwright: facts + axe + screenshots)
    ├─ cheerio parse → link check
    ├─ executeRules(ctx)  → RuleResult[]  (pure, synchronous)
    └─ scoring → ReportPayload
  upload screenshots → save pp_reports → finalize pp_audits row
/audits/[id] server component branches on status: ProgressView | error card | ReportView
GET /api/audits/[id]/pdf → renderToBuffer(ReportPdf(...)) (fetches screenshot URLs)
```

State management is deliberately thin: server components fetch from Supabase
per-request (`dynamic = "force-dynamic"` everywhere data is shown); the only
client state is form/poll state in `audit-form.tsx` and `progress-view.tsx`.
The database row **is** the job state — there is no in-memory queue to keep
in sync beyond the dedupe `Set`.

## Security model

- No auth by design (single-user MVP). Do not add auth piecemeal; if it is
  ever needed, gate the API routes and replace the permissive RLS policies
  together.
- SSRF guard: `validate.ts` blocks localhost/private-range/`.local` hosts.
  If you touch URL handling, keep this — the server fetches user-supplied
  URLs with Playwright and `fetch`.
- Supabase keys are server-only; all client data flows through server
  components or the three API routes.
- `bypassCSP: true` in the browser collector affects only the audited page's
  CSP inside our sandboxed Chromium (needed to inject axe-core on strict-CSP
  sites like stripe.com). Do not remove it.

## Logging & error handling

- `src/lib/audit/logger.ts` prefixes everything with `[product-polish]` —
  grep server output for that.
- Collector failures never abort an audit: they produce `ok: false` facts,
  dependent rules return status `error`, and the report shows a "Partial
  audit" banner from `metadata.degraded`.
- A rule that throws is caught in `executor.ts` and becomes an `error` result.
- Browser-load failures are mapped to human-readable messages in
  `friendlyLoadError()` (browser.ts) before being stored in `pp_audits.error`.
- Timeouts: page nav 30s, networkidle 10s (best-effort), Lighthouse 55s,
  link requests 8s each, whole audit 90s (`AUDIT_BUDGET_MS`) plus a runner
  watchdog at +15s that force-fails the DB row.

## Platform notes (Windows dev, Node server deploy)

- Developed and verified on Windows; paths in code are platform-agnostic.
- The Lighthouse collector **spawns Playwright's Chromium binary directly**
  (`chromium.executablePath()`) with `--remote-debugging-port` and
  `--no-sandbox` (the sandbox stalls startup in restricted environments),
  then waits up to 20s for the CDP port. This is the most environment-
  sensitive code in the repo.
- Deployment requires a persistent Node process that can launch Chromium
  (VM/container/`next start`). **Playwright will not run on Vercel/serverless
  functions**; the rest of the app is Vercel-compatible.
- Node 22+ expected (uses `AbortSignal.timeout`, `fetch`, require-ESM interop
  for the dynamic `import("lighthouse")` in the compiled CJS server bundle).

## Known limitations & intentional gaps

- Audits only the **single submitted page** (plus HEAD checks on sampled
  links) — not a crawler.
- Job execution is **in-process**: if the server restarts mid-audit, the row
  stays `running` forever (the watchdog only fires while the process lives).
  A startup sweep marking stale `running` rows as failed is known debt.
- Three UX rules (`loading-states`, `empty-states`, `success-messages`)
  intentionally return `not_supported` — verifying them would require
  submitting real forms on third-party sites.
- `forms/error-messages` and `forms/input-validation` are static heuristics
  and say so in their `details` text; keep that honesty if you refine them.
- Network byte sizes come from Playwright `request.sizes()` and can be 0 for
  cached/opaque responses; `perf-js-size` returns `skipped` in that case.
- Determinism is per-run: live sites and Lighthouse's simulated throttling
  cause score variance between runs. "Deterministic" means rule logic, not
  identical scores across runs.
- No tests, no CI, no auth, no multi-user — all deliberate MVP scope.

## Fragile areas — modify with care

- **`collectors/lighthouse.ts`**: the spawn-args / port-wait / dynamic-import
  dance is load-bearing. Test with `scripts/smoke.ts` after any change; a
  broken Lighthouse degrades silently to `error` results.
- **`runner.ts` job lifecycle**: progress writes are throttled (400ms) and
  fire-and-forget on purpose; the final `updateAudit` to `completed` must
  stay `await`ed or reports can appear before the row says completed.
- **`globals.css` `@theme inline` block**: shadcn/Tailwind v4 utilities map
  through these variables; renaming one silently un-styles components. Fonts:
  the `--font-sans`/`--font-geist-mono` variables are attached to `<html>` in
  `layout.tsx` — moving them to `<body>` breaks font resolution (this bug
  already happened once).
- **PDF text**: base-14 Helvetica cannot render `≤ ≥ ✓`; route any new
  dynamic strings through `pdfSafe()` in `report-pdf.tsx`.
- **`ReportPdf` is called as a plain function** (not JSX) in the PDF route so
  `renderToBuffer` receives the `<Document>` element directly. Keep it that way.
- Do not edit `src/components/ui/*` by hand beyond trivial tweaks — they are
  shadcn-generated; regenerate with `npx shadcn add <name> -o`.

## Maintenance map

- **Add an audit rule** → create `src/lib/audit/rules/<category>/<name>.ts`
  exporting `rule = defineRule({...})`, then add it to `rules/index.ts`.
  Nothing else changes; scoring, UI, and PDF pick it up automatically.
- **Add a new fact for rules to use** → extend `AuditContext` in `types.ts`,
  populate it in the relevant collector, and thread it through `engine.ts`'s
  ctx assembly. Rules must stay pure (no network/browser access).
- **Add a category** → `CATEGORIES` + `CATEGORY_LABELS` in `types.ts` and
  `CATEGORY_WEIGHTS` in `scoring.ts` (weights need not sum to 100; they are
  renormalized over categories that actually scored).
- **Change scoring/verdict thresholds** → `scoring.ts` only. The UI/PDF read
  computed scores from the DB, so old reports keep their stored scores.
- **Change report visuals** → web: `src/components/report/*`; PDF:
  `src/lib/pdf/report-pdf.tsx`. They are intentionally parallel
  implementations — a content change usually means editing both.
- **Change audit progress steps** → `engine.ts` step names/percentages and
  the `STEPS` list in `progress-view.tsx` must stay in sync (matching is by
  string prefix).
- **Change DB shape** → new file in `supabase/migrations/`, then update the
  row types and queries in `src/lib/db.ts` (the only module that talks to
  Supabase), and `runner.ts` if job fields changed.
- **Change screenshot devices/viewports** → `VIEWPORTS` in
  `collectors/browser.ts`; also the `device` CHECK constraint in the DB, the
  `responsive/*` rules, `ScreenshotTabs`, and the PDF screenshot widths.
- **Change retention behavior** → `cleanup.ts`; it is invoked from
  `runner.startAudit()` and the dashboard page, throttled by module state.
- **Changing `next.config.ts` externals or upgrading playwright/lighthouse**
  → re-verify with a real audit through `npm run build && npm start`, not
  just dev mode.
