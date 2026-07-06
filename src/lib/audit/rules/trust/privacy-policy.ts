import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "trust-privacy-policy",
  title: "Privacy Policy",
  category: "trust",
  severity: "serious",
  impact: "medium",
  effort: "low",
  description:
    "A linked privacy policy is legally required in most jurisdictions (GDPR, CCPA) and expected by users before they share data.",
  recommendation:
    "Publish a privacy policy page and link it from the footer of every page.",
  evaluate(ctx) {
    const $ = ctx.$;
    const links: string[] = [];
    $("a[href]").each((_, el) => {
      const href = ($(el).attr("href") ?? "").toLowerCase();
      const text = $(el).text().trim().toLowerCase();
      if (/privacy|datenschutz/.test(href) || /privacy/.test(text)) {
        links.push(($(el).attr("href") ?? "").slice(0, 120));
      }
    });
    if (links.length > 0) {
      return passed("A privacy policy link is present.", [...new Set(links)].slice(0, 2));
    }
    return failed("No privacy policy link was found on the page.");
  },
});
