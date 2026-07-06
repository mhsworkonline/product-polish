/**
 * Audit engine orchestrator.
 *
 * Pipeline: validate URL → collect facts (Playwright + Lighthouse in
 * parallel, then link checks) → execute rules → calculate scores → assemble
 * the report payload. The whole run is bounded by a 90-second budget; if a
 * collector can't finish in time it degrades gracefully and dependent rules
 * report `error` instead of fabricating results.
 */
import { load } from "cheerio";
import { collectBrowserFacts } from "./collectors/browser";
import { collectLighthouseFacts } from "./collectors/lighthouse";
import { collectLinkFacts } from "./collectors/links";
import { executeRules } from "./executor";
import {
  calculateCategoryScores,
  calculateOverallScore,
  deriveVerdict,
} from "./scoring";
import type {
  AuditContext,
  AuditProgress,
  LighthouseFacts,
  ReportPayload,
  ViewportResult,
} from "./types";
import { log } from "./logger";

export const AUDIT_BUDGET_MS = 90_000;

export interface EngineResult {
  ok: boolean;
  error?: string;
  payload?: ReportPayload;
  screenshots?: ViewportResult[];
}

type ProgressFn = (p: AuditProgress) => void;

export async function runAuditEngine(
  url: string,
  onProgress: ProgressFn,
): Promise<EngineResult> {
  const startedAt = Date.now();
  const deadline = startedAt + AUDIT_BUDGET_MS;
  const degraded: string[] = [];

  try {
    onProgress({ step: "Starting audit", progress: 4 });

    // Lighthouse and the Playwright session hit the site independently, so
    // they run concurrently to stay inside the time budget.
    const lighthousePromise: Promise<LighthouseFacts> = collectLighthouseFacts(
      url,
    ).catch((err) => ({
      ok: false as const,
      error: err instanceof Error ? err.message : String(err),
      performanceScore: null,
      fcpMs: null,
      lcpMs: null,
      speedIndexMs: null,
      tbtMs: null,
      cls: null,
    }));

    const browserSteps: Record<string, number> = {
      "Loading page": 12,
      "Analyzing rendered page": 24,
      "Testing keyboard navigation": 30,
      "Running accessibility scan (axe-core)": 36,
      "Capturing screenshots": 46,
    };
    const browser = await collectBrowserFacts(url, (step) => {
      onProgress({ step, progress: browserSteps[step] ?? 20 });
    });

    if (!browser.ok) {
      return {
        ok: false,
        error: browser.error ?? "The website could not be loaded.",
      };
    }

    onProgress({ step: "Parsing HTML", progress: 55 });
    const $ = load(browser.html);

    onProgress({ step: "Checking links", progress: 62 });
    const links = await withDeadline(
      collectLinkFacts($, browser.finalUrl),
      Math.max(deadline - Date.now() - 25_000, 5_000),
      { ok: false, checked: [], totalInternal: 0 },
      () => degraded.push("Link checking did not finish in time."),
    );

    onProgress({ step: "Running Lighthouse", progress: 72 });
    const lighthouse = await withDeadline(
      lighthousePromise,
      Math.max(deadline - Date.now() - 6_000, 2_000),
      {
        ok: false,
        error: "Lighthouse did not finish within the audit time budget.",
        performanceScore: null,
        fcpMs: null,
        lcpMs: null,
        speedIndexMs: null,
        tbtMs: null,
        cls: null,
      },
      () => degraded.push("Lighthouse did not finish within the time budget."),
    );
    if (!lighthouse.ok && lighthouse.error) {
      if (!degraded.some((d) => d.includes("Lighthouse"))) {
        degraded.push(`Lighthouse failed: ${lighthouse.error}`);
      }
    }
    if (!browser.axe.ok && browser.axe.error) {
      degraded.push(`axe-core failed: ${browser.axe.error}`);
    }

    onProgress({ step: "Executing audit rules", progress: 84 });
    const ctx: AuditContext = {
      url,
      finalUrl: browser.finalUrl,
      isHttps: browser.finalUrl.startsWith("https://"),
      pageTitle: browser.pageTitle,
      html: browser.html,
      $,
      browser,
      lighthouse,
      axe: browser.axe,
      links,
      requests: browser.requests,
      consoleErrors: browser.consoleErrors,
      viewports: browser.viewports,
      page: browser.page,
    };
    const results = executeRules(ctx);

    onProgress({ step: "Calculating scores", progress: 92 });
    const categoryScores = calculateCategoryScores(results);
    const overallScore = calculateOverallScore(categoryScores);
    const verdict = deriveVerdict(overallScore, results);

    const totalJsBytes = browser.requests
      .filter((r) => r.resourceType === "script")
      .reduce((s, r) => s + r.bytes, 0);
    const totalImageBytes = browser.requests
      .filter((r) => r.resourceType === "image")
      .reduce((s, r) => s + r.bytes, 0);

    const payload: ReportPayload = {
      results,
      categoryScores,
      overallScore,
      verdict,
      metadata: {
        url,
        finalUrl: browser.finalUrl,
        pageTitle: browser.pageTitle,
        auditedAt: new Date(startedAt).toISOString(),
        durationMs: Date.now() - startedAt,
        lighthouse,
        totalRequests: browser.requests.length,
        totalJsBytes,
        totalImageBytes,
        consoleErrorCount: browser.consoleErrors.length,
        axePassCount: browser.axe.passCount,
        degraded,
      },
    };

    log.info(
      `audit finished for ${url}: score ${overallScore}, ${results.length} rules, ${Date.now() - startedAt}ms`,
    );
    return { ok: true, payload, screenshots: browser.viewports };
  } catch (err) {
    log.error("audit engine failed", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Resolves with a fallback (and notes degradation) when a task overruns. */
async function withDeadline<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
  onTimeout: () => void,
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => {
          onTimeout();
          resolve(fallback);
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
