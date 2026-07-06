import { defineRule, collectorError, failed, partial, passed, formatMs } from "../define";

export const rule = defineRule({
  id: "perf-lcp",
  title: "Largest Contentful Paint",
  category: "performance",
  severity: "serious",
  impact: "high",
  effort: "medium",
  description:
    "Largest Contentful Paint (LCP) measures how quickly the main content becomes visible. Good experiences stay under 2.5 seconds.",
  recommendation:
    "Optimize the largest above-the-fold element: compress and preload the hero image, inline critical CSS and reduce server response time.",
  evaluate(ctx) {
    const lcp = ctx.lighthouse.lcpMs;
    if (!ctx.lighthouse.ok || lcp === null) {
      return collectorError("Lighthouse did not report LCP for this page.");
    }
    const details = `Largest Contentful Paint: ${formatMs(lcp)} (good ≤ 2.5 s, poor > 4 s).`;
    if (lcp <= 2_500) return passed(details);
    if (lcp <= 4_000) return partial(50, details);
    return failed(details);
  },
});
