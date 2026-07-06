import { defineRule, failed, passed } from "../define";

const CTA_PATTERN =
  /\b(get started|sign ?up|sign ?in|log ?in|try|start|buy|order|book|subscribe|download|contact|join|register|learn more|request|demo|shop|add to cart|donate|apply|explore|browse)\b/i;

export const rule = defineRule({
  id: "ux-cta-presence",
  title: "CTA Presence",
  category: "ux",
  severity: "serious",
  impact: "high",
  effort: "low",
  description:
    "A page should present at least one clear call to action so visitors know what to do next.",
  recommendation:
    "Add a prominent, action-oriented button (e.g. “Get Started”, “Contact Us”) near the top of the page.",
  evaluate(ctx) {
    const $ = ctx.$;
    const candidates: string[] = [];
    $(
      'button, [role="button"], input[type="submit"], a[class*="btn" i], a[class*="button" i], a[class*="cta" i]',
    ).each((_, el) => {
      const text = ($(el).text() || $(el).attr("value") || "").trim();
      if (text) candidates.push(text.slice(0, 60));
    });
    const ctaLinks: string[] = [];
    $("a").each((_, el) => {
      const text = $(el).text().trim();
      if (text && CTA_PATTERN.test(text)) ctaLinks.push(text.slice(0, 60));
    });
    const all = [...new Set([...candidates, ...ctaLinks])];
    const strong = all.filter((t) => CTA_PATTERN.test(t));
    if (strong.length > 0) {
      return passed(
        `Found ${strong.length} clear call(s) to action.`,
        strong.slice(0, 5),
      );
    }
    if (candidates.length > 0) {
      return passed(
        `Found ${candidates.length} button(s), though none use classic action wording.`,
        candidates.slice(0, 5),
      );
    }
    return failed("No buttons or action-oriented links were found on the page.");
  },
});
