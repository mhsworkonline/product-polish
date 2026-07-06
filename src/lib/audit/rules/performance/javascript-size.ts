import { defineRule, failed, partial, passed, skipped, formatBytes } from "../define";

const GOOD_BYTES = 350 * 1024;
const POOR_BYTES = 900 * 1024;

export const rule = defineRule({
  id: "perf-js-size",
  title: "JavaScript Size",
  category: "performance",
  severity: "moderate",
  impact: "medium",
  effort: "high",
  description:
    "Total transferred JavaScript. Heavy bundles slow down parsing and interactivity, especially on mobile devices.",
  recommendation:
    "Code-split large bundles, remove unused dependencies, lazy-load below-the-fold widgets and enable modern compression (brotli).",
  evaluate(ctx) {
    const scripts = ctx.requests.filter((r) => r.resourceType === "script");
    if (scripts.length === 0) {
      return passed("No external JavaScript files were loaded.");
    }
    const total = scripts.reduce((sum, r) => sum + r.bytes, 0);
    if (total === 0) {
      return skipped(
        "JavaScript transfer sizes could not be measured for this page.",
      );
    }
    const details = `${scripts.length} script file(s), ${formatBytes(total)} transferred (good ≤ ${formatBytes(GOOD_BYTES)}).`;
    const heaviest = [...scripts]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 5)
      .map((r) => `${formatBytes(r.bytes)} — ${r.url}`);
    if (total <= GOOD_BYTES) return passed(details, heaviest);
    if (total <= POOR_BYTES) return partial(50, details, heaviest);
    return failed(details, heaviest);
  },
});
