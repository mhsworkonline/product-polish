import { defineRule, collectorError, failed, partial, passed, formatMs } from "../define";

export const rule = defineRule({
  id: "perf-fcp",
  title: "First Contentful Paint",
  category: "performance",
  severity: "moderate",
  impact: "medium",
  effort: "medium",
  description:
    "First Contentful Paint (FCP) measures how quickly anything renders. Good experiences stay under 1.8 seconds.",
  recommendation:
    "Reduce render-blocking resources: defer non-critical CSS/JS, use font-display: swap and improve server response time.",
  evaluate(ctx) {
    const fcp = ctx.lighthouse.fcpMs;
    if (!ctx.lighthouse.ok || fcp === null) {
      return collectorError("Lighthouse did not report FCP for this page.");
    }
    const details = `First Contentful Paint: ${formatMs(fcp)} (good ≤ 1.8 s, poor > 3 s).`;
    if (fcp <= 1_800) return passed(details);
    if (fcp <= 3_000) return partial(50, details);
    return failed(details);
  },
});
