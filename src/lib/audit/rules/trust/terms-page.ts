import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "trust-terms",
  title: "Terms Page",
  category: "trust",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Terms of service protect your business and signal legitimacy; users and payment providers expect to find them.",
  recommendation:
    "Publish a terms of service page and link it from the footer next to the privacy policy.",
  evaluate(ctx) {
    const $ = ctx.$;
    const links: string[] = [];
    $("a[href]").each((_, el) => {
      const href = ($(el).attr("href") ?? "").toLowerCase();
      const text = $(el).text().trim().toLowerCase();
      if (
        /terms|conditions|\btos\b|legal/.test(href) ||
        /terms|conditions/.test(text)
      ) {
        links.push(($(el).attr("href") ?? "").slice(0, 120));
      }
    });
    if (links.length > 0) {
      return passed("A terms/legal link is present.", [...new Set(links)].slice(0, 2));
    }
    return failed("No terms of service or legal link was found on the page.");
  },
});
