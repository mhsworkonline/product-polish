import { defineRule, failed, passed, skipped } from "../define";

export const rule = defineRule({
  id: "nav-broken-links",
  title: "Broken Links",
  category: "navigation",
  severity: "serious",
  impact: "high",
  effort: "low",
  description:
    "Internal links returning errors frustrate visitors and hurt search rankings. The audit verifies a sample of internal links.",
  recommendation:
    "Fix or remove links that return 4xx/5xx responses and add redirects for pages that moved.",
  evaluate(ctx) {
    const { checked, totalInternal } = ctx.links;
    if (checked.length === 0) {
      return skipped("No internal links were found to verify.");
    }
    const broken = checked.filter((l) => !l.ok);
    const scope =
      totalInternal > checked.length
        ? ` (sampled ${checked.length} of ${totalInternal} internal links)`
        : "";
    if (broken.length === 0) {
      return passed(`All ${checked.length} checked internal link(s) resolve${scope}.`);
    }
    return failed(
      `${broken.length} of ${checked.length} checked internal link(s) are broken${scope}.`,
      broken.map((l) => `${l.status || l.error || "error"} — ${l.url}`).slice(0, 8),
    );
  },
});
