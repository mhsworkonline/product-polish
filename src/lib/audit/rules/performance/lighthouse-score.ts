import { defineRule, collectorError, failed, partial, passed } from "../define";

export const rule = defineRule({
  id: "perf-lighthouse-score",
  title: "Lighthouse Performance Score",
  category: "performance",
  severity: "serious",
  impact: "high",
  effort: "medium",
  description:
    "Google Lighthouse's overall performance score (0–100) summarizes loading speed, interactivity and visual stability.",
  recommendation:
    "Aim for a Lighthouse performance score of 90+. Compress images, reduce JavaScript, enable caching and serve assets over a CDN.",
  evaluate(ctx) {
    const lh = ctx.lighthouse;
    if (!lh.ok || lh.performanceScore === null) {
      return collectorError(
        `Lighthouse could not complete on this page${lh.error ? `: ${lh.error}` : "."}`,
      );
    }
    const score = lh.performanceScore;
    const details = `Lighthouse performance score: ${score}/100.`;
    if (score >= 90) return passed(details);
    if (score >= 50) return partial(score, details);
    return failed(details, undefined, score);
  },
});
