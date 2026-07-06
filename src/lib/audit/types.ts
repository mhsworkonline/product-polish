/**
 * Core domain types for the Product Polish audit engine.
 *
 * The engine is deterministic: collectors gather raw facts about a page
 * (via Playwright, Lighthouse, axe-core and Cheerio), then pure rule
 * modules evaluate those facts. No AI is involved at runtime.
 */
import type { CheerioAPI } from "cheerio";

export const CATEGORIES = [
  "performance",
  "accessibility",
  "ux",
  "navigation",
  "forms",
  "responsive",
  "visual",
  "trust",
  "content",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  performance: "Performance",
  accessibility: "Accessibility",
  ux: "UX",
  navigation: "Navigation",
  forms: "Forms",
  responsive: "Responsive Design",
  visual: "Visual Consistency",
  trust: "Trust",
  content: "Content",
};

export type Severity = "critical" | "serious" | "moderate" | "minor";
export type Level = "high" | "medium" | "low";

/**
 * passed / failed — the rule ran and reached a verdict.
 * partial        — the rule ran; the page partially meets the bar (score 1-99).
 * skipped        — the rule does not apply to this page (e.g. no forms).
 * not_supported  — the check cannot be implemented reliably with the
 *                  available tooling; reported honestly, never fabricated.
 * error          — a collector the rule depends on failed (e.g. Lighthouse
 *                  crashed); excluded from scoring.
 */
export type RuleStatus =
  | "passed"
  | "failed"
  | "partial"
  | "skipped"
  | "not_supported"
  | "error";

export interface RuleResult {
  id: string;
  title: string;
  category: Category;
  severity: Severity;
  status: RuleStatus;
  passed: boolean;
  /** 0-100. For binary rules this is 0 or 100; metric rules may be partial. */
  score: number;
  description: string;
  recommendation: string;
  impact: Level;
  effort: Level;
  /** Human-readable detail about what was found on this specific page. */
  details: string;
  /** Concrete evidence, e.g. offending URLs or element snippets (capped). */
  evidence: string[];
}

/** What a rule's evaluate() returns; static metadata is merged in by the executor. */
export interface RuleOutcome {
  status: RuleStatus;
  /** Optional 0-100 partial score; defaults to 100 for passed, 0 for failed. */
  score?: number;
  details: string;
  evidence?: string[];
}

export interface AuditRule {
  id: string;
  title: string;
  category: Category;
  severity: Severity;
  impact: Level;
  effort: Level;
  description: string;
  recommendation: string;
  evaluate(ctx: AuditContext): RuleOutcome;
}

// ---------------------------------------------------------------------------
// Collected facts (the AuditContext rules evaluate against)
// ---------------------------------------------------------------------------

export interface NetworkRequest {
  url: string;
  resourceType: string;
  status: number;
  /** Response body size in bytes; 0 when unavailable. */
  bytes: number;
}

export interface LinkCheckResult {
  url: string;
  status: number;
  ok: boolean;
  error?: string;
  /** True when the link was found inside <nav>/<header>. */
  inNav: boolean;
}

export interface ViewportResult {
  device: "desktop" | "tablet" | "mobile";
  width: number;
  height: number;
  captured: boolean;
  /** document.scrollWidth exceeded viewport width (horizontal overflow). */
  horizontalOverflow: boolean;
  /** PNG buffer; stripped before persisting the context. */
  screenshot?: Buffer;
}

export interface AxeViolation {
  id: string;
  impact: string | null;
  description: string;
  help: string;
  nodes: number;
  sampleTargets: string[];
}

export interface AxeFacts {
  ok: boolean;
  error?: string;
  violations: AxeViolation[];
  passCount: number;
}

export interface LighthouseFacts {
  ok: boolean;
  error?: string;
  performanceScore: number | null;
  /** Milliseconds. */
  fcpMs: number | null;
  lcpMs: number | null;
  speedIndexMs: number | null;
  tbtMs: number | null;
  cls: number | null;
}

export interface PageFacts {
  /** Distinct font families actually rendered on visible elements. */
  fontFamilies: string[];
  /** Distinct border-radius values used on buttons/links styled as buttons. */
  buttonRadii: string[];
  /** Distinct visible focusable elements reached by pressing Tab. */
  keyboardStops: number;
  keyboardTrap: boolean;
  hasFooter: boolean;
  bodyText: string;
}

export interface BrowserFacts {
  ok: boolean;
  error?: string;
  finalUrl: string;
  pageTitle: string;
  html: string;
  consoleErrors: string[];
  requests: NetworkRequest[];
  viewports: ViewportResult[];
  page: PageFacts;
  axe: AxeFacts;
}

export interface AuditContext {
  /** URL as entered (normalized). */
  url: string;
  finalUrl: string;
  isHttps: boolean;
  pageTitle: string;
  html: string;
  $: CheerioAPI;
  browser: BrowserFacts;
  lighthouse: LighthouseFacts;
  axe: AxeFacts;
  links: {
    ok: boolean;
    checked: LinkCheckResult[];
    totalInternal: number;
  };
  requests: NetworkRequest[];
  consoleErrors: string[];
  viewports: ViewportResult[];
  page: PageFacts;
}

// ---------------------------------------------------------------------------
// Scores and report payloads
// ---------------------------------------------------------------------------

export interface CategoryScore {
  category: Category;
  label: string;
  /** null when no rule in the category produced a scoreable result. */
  score: number | null;
  weight: number;
  passed: number;
  failed: number;
  total: number;
}

export type VerdictLevel =
  | "ready"
  | "nearly-ready"
  | "needs-work"
  | "not-ready";

export interface Verdict {
  level: VerdictLevel;
  label: string;
  summary: string;
}

export interface ReportMetadata {
  url: string;
  finalUrl: string;
  pageTitle: string;
  auditedAt: string;
  durationMs: number;
  lighthouse: LighthouseFacts;
  totalRequests: number;
  totalJsBytes: number;
  totalImageBytes: number;
  consoleErrorCount: number;
  axePassCount: number;
  degraded: string[];
}

export interface ReportPayload {
  results: RuleResult[];
  categoryScores: CategoryScore[];
  overallScore: number;
  verdict: Verdict;
  metadata: ReportMetadata;
}

export type AuditStatus = "pending" | "running" | "completed" | "failed";

export interface AuditProgress {
  step: string;
  progress: number;
}
