# ARCHITECTURE.md — Why Product Polish is built this way

This document explains the reasoning behind the implementation. For how to
work on the code, see CLAUDE.md.

## System overview

Product Polish is a monolith: one Next.js 15 server hosts the UI, the HTTP
API, **and** the audit workload (headless Chromium, Lighthouse, axe-core).
Supabase provides Postgres and object storage. There is no queue, no worker
fleet, no auth service.

```
Browser ── POST /api/audits ──► Next.js Node process
                                  ├─ runner (floating promise per audit)
                                  │    └─ engine → collectors → rules → scores
                                  ├─ pp_* tables / pp_screenshots bucket (Supabase)
Browser ◄─ poll GET /api/audits/[id] ─ reads the pp_audits row
Browser ◄─ /audits/[id] (RSC) ─ report from pp_reports + screenshots
Browser ◄─ /api/audits/[id]/pdf ─ @react-pdf/renderer on demand
```

The monolith was chosen deliberately: the product is a single-user MVP whose
entire value is the audit pipeline. A separate worker/queue tier would add
deployment surface without changing any user-visible behavior at this scale.
The cost of that choice is documented honestly below (see Trade-offs).

## The core design decision: collectors vs. rules

The engine is split into two phases with a hard boundary:

1. **Collectors** (`collectors/`) do all I/O — Playwright page session,
   Lighthouse run, link HEAD requests — and produce a plain-data
   `AuditContext` (facts: HTML, network requests, console errors, axe
   violations, computed-style samples, screenshot buffers, link statuses).
2. **Rules** (`rules/`) are pure, synchronous functions
   `(ctx: AuditContext) => RuleOutcome`. They never touch the network or the
   browser.

Why: this is what makes "deterministic, no AI, extensible" real rather than
aspirational. Rules become trivially testable (build a context by hand),
adding a rule cannot introduce new I/O or timing hazards, and one page load
serves all 33 checks instead of each check re-fetching the site. It also
means a rule can never hang the audit — only collectors have timeouts.

The registry (`rules/index.ts`) is a static import list rather than
filesystem discovery because Next.js bundles server code; dynamic
`readdir`-based loading breaks under bundling, while explicit imports are
tree-shakeable, typo-checked by TypeScript, and make the rule set reviewable
in one file.

## Honest results as a type-system feature

`RuleStatus` has six values: `passed / failed / partial / skipped /
not_supported / error`. This is the spec's "never fabricate results"
requirement encoded structurally:

- `not_supported` — the check is impossible to do reliably with static
  tooling (loading states, empty states, success messages require submitting
  real forms on someone else's live site). These render as "Not Yet
  Supported" and are excluded from scoring.
- `skipped` — the check doesn't apply (no forms on the page).
- `error` — a collector the rule depends on failed (e.g. Lighthouse crashed).
  Also excluded from scoring, and surfaced in a "Partial audit" banner via
  `metadata.degraded`.

Only `passed / failed / partial` affect scores. The alternative — folding
these cases into pass/fail — would silently punish sites for our tooling
failures or reward them for undetectable properties.

## Scoring model

Category score = severity-weighted mean of rule scores (critical 4, serious
3, moderate 2, minor 1), where binary rules score 0/100 and metric rules
(Lighthouse score, LCP, FCP, JS size) can score partially against published
thresholds (e.g. LCP good ≤ 2.5s / poor > 4s, matching Lighthouse's own
buckets — chosen so results are defensible, not invented).

Overall score = category-weighted mean, with weights **renormalized over
categories that produced a score**. Renormalization is the important part: a
page with no forms shouldn't lose or gain points for Forms, and a Lighthouse
failure shouldn't zero out Performance — it should remove it from the
denominator.

Verdict thresholds (`deriveVerdict`) combine the overall score with a count
of failed *critical* rules so a site can't be "Ready to Launch" on a high
average while, say, serving over HTTP.

## Job execution: floating promise + DB-as-job-state

`POST /api/audits` creates the `pp_audits` row and starts the audit as an
un-awaited promise inside the server process, tracked in a
`globalThis.__ppRunningAudits` set (globalThis so dev-server HMR doesn't
double-run jobs). The response returns immediately; the client polls the row.

Why not a queue/worker: single-user tool, one server, and the 90-second cap
bounds resource usage. Why not keep the HTTP request open for the whole
audit: a closed tab would abort the request and orphan the audit.

Making the **database row the only job state** (status/current_step/progress
columns) means the progress UI, the dashboard, and any future process all
read one source of truth; there is no in-memory state to synchronize except
the dedupe set. Progress writes are throttled (400 ms) and fire-and-forget so
database latency can never slow the audit itself.

Known consequence: if the process dies mid-audit, the row is stuck at
`running` (the +15s watchdog only fires in a live process). Accepted for the
MVP; the fix (a startup sweep) is listed as debt in CLAUDE.md.

## Time budget design

The spec caps audits at 90 seconds. Budget is enforced by composition, not a
single kill switch:

- Lighthouse runs **in parallel** with the Playwright session from t=0 (they
  hit the site independently), because sequentially the two slowest steps
  (~30s + ~45s worst case) would blow the budget. Total ≈ max(browser, LH).
- Each collector has its own timeout (nav 30s, Lighthouse 55s, links 8s per
  request), and `engine.ts` additionally races the late stages against the
  remaining budget via `withDeadline`, degrading to fallback facts and a
  `degraded` note instead of failing the audit.
- The runner keeps a last-resort watchdog that force-fails the DB row at
  budget + 15s so the UI can never spin forever.

Graceful degradation was preferred over strict abort because a report with
"Lighthouse didn't finish" is far more useful than no report.

## Notable collector decisions (each earned by a real failure)

- **`bypassCSP: true`** on the Playwright context: stripe.com's CSP blocked
  `addScriptTag` for axe-core during verification. Bypassing CSP affects only
  our sandboxed session, not the measured page behavior.
- **axe-core injected from `axeCore.source`** (the package's own injectable
  string) instead of `createRequire`/`readFileSync`: survives both tsx (ESM)
  and Next's compiled CJS bundle without path resolution tricks.
- **Lighthouse gets its own Chromium**, spawned directly from
  `chromium.executablePath()` with a random CDP port, `--no-sandbox` and
  `--disable-dev-shm-usage`: Lighthouse drives Chrome via CDP and conflicts
  with Playwright's protocol session; the sandbox flag exists because
  sandboxed startup stalled >10s in restricted environments during testing.
  Lighthouse itself is dynamic-imported because it is ESM-only, and stays in
  `serverExternalPackages` so the import survives bundling (Node 22's
  require-ESM interop makes this work in the compiled server).
- **Pill-radius normalization** in the computed-style sampler: CSS
  `border-radius: 9999px` computes to ~3.4e7px, which made every pill button
  look like a distinct style; values > 500px collapse to `"pill"`.
- **Link checking uses HEAD with GET fallback** (405/403/501) and caps at 20
  links with concurrency 5 — bounded, polite, and deterministic (nav links
  sorted first so the most important links are always in the sample).
- **Screenshots are viewport JPEGs (quality 80), not full-page PNGs** —
  full-page captures of long marketing pages are multi-MB and slow to upload;
  the above-the-fold view at three widths is what the report actually needs.

## Database design rationale

Four tables, prefixed `pp_` because the app shares a Supabase project with
unrelated apps (a user-imposed constraint; the prefix is the namespace).

- Report payload (`results`, `metadata`) is **JSONB, not normalized rows**:
  reports are written once, read whole, and never queried per-finding. A
  `pp_findings` table would add joins for zero query benefit. The JSON shape
  is versioned implicitly by the TypeScript types in `db.ts`.
- Denormalized summary columns on `pp_audits` (`overall_score`,
  `category_scores`, `verdict`) exist so the dashboard renders from a single
  cheap select without touching the large report JSON.
- `pp_screenshots` is a table (not just storage paths in the report JSON)
  because retention cleanup needs to query "older than N days" and delete
  storage objects + rows atomically enough.
- RLS is enabled with allow-all `anon` policies rather than disabled: the
  exposure is identical for this no-auth MVP, but it keeps the tables from
  tripping Supabase's "RLS disabled" advisory and leaves policy hooks in
  place for future auth.

Storage: one public bucket (`pp_screenshots`), paths `{auditId}/{device}.jpg`.
Public URLs avoid signing logic in the report page and PDF renderer; audit
IDs are UUIDs, so URLs are unguessable-in-practice, which is the accepted
privacy bar for this tool.

**Retention** runs opportunistically (on audit start and dashboard load,
throttled to once/hour per process) instead of via cron, because the MVP has
no scheduler tier and "roughly daily under any real usage" satisfies the
30-day requirement without new infrastructure.

## Web report vs. PDF: two renderers on one data shape

The interactive report (React + Recharts) and the PDF
(@react-pdf/renderer) are **parallel presentations of the same
`ReportPayload`**, not a shared component tree. react-pdf implements its own
layout engine — DOM components and Recharts cannot render into it — so
sharing was never actually available. The PDF draws its "charts" with plain
`View` rectangles (bars) rather than SVG for reliability, and uses base-14
Helvetica (no font embedding/fetching at runtime); consequently glyphs
outside WinAnsi (`≤ ≥ ✓`) are sanitized via `pdfSafe()`.

PDFs are generated on demand per download rather than stored, because
rendering takes ~1s, needs no history, and storing them would duplicate the
screenshot retention problem.

## UI decisions

- Server components fetch directly from `db.ts`; the only client components
  are those that need interactivity (URL form, poll loop, tabs, charts).
  No client-side state library — the app has no shared client state.
- The progress page polls at 1.2s and then `router.refresh()`es so the same
  route (`/audits/[id]`) serves progress, failure, and report by branching on
  the row status. One URL per audit forever — shareable and bookmarkable at
  any stage.
- Theme is Tailwind v4 CSS variables in `globals.css` (teal primary, dark
  slate sidebar per the design brief). The status palette
  (good/warn/bad) was validated for CVD separation and contrast before use,
  and every colored score is accompanied by its numeric label so color is
  never the only encoding.

## Security model

- **SSRF is the main threat** for a "fetch any URL" service:
  `validate.ts` rejects non-http(s) schemes and private/loopback/link-local
  hosts before anything fetches the URL. (DNS-rebinding to private IPs is
  not defended — accepted for a locally-run single-user tool.)
- Supabase credentials never reach the browser (`server-only` imports,
  non-public env names); all reads go through server components/API routes.
- No auth/authorization by design; see Omitted features.

## Trade-offs made knowingly

| Choice | Cost accepted |
|---|---|
| Audits run in the web server process | Server restart orphans `running` rows; heavy audits share CPU with page rendering |
| Single-page audit, 20-link sample | Not a site crawler; findings describe one page |
| Simulated Lighthouse throttling on live sites | Scores vary run-to-run; "deterministic" means the rule logic, not identical numbers |
| Public screenshot bucket | Anyone with an audit UUID can view screenshots |
| Static-heuristic form rules | Can't see JS-only validation; rules say so in their output |
| No tests/CI | Verification is the smoke script + real end-to-end audits |

## Features intentionally omitted (per spec non-goals)

Authentication, billing, teams/multi-user, GitHub/repository analysis,
browser extension, chat, admin panel, analytics dashboard. Do not add these
"while you're in there."

## Extension points and refactoring opportunities

- **New rules** are the designed extension point (one file + one registry
  line). New *facts* extend `AuditContext` + one collector.
- Multi-page crawling would slot in at `engine.ts` (loop the collector over
  discovered URLs, aggregate contexts) without touching rules.
- If audits ever need to survive restarts or scale horizontally, extract
  `runner.ts`'s job body behind a queue; the engine itself is already
  process-agnostic (the smoke script proves it runs outside Next).
- A startup sweep for stale `running` audits is the highest-value small fix.
- Rule unit tests against hand-built contexts are the highest-value testing
  investment; the pure-rule design was chosen partly to make that cheap.
