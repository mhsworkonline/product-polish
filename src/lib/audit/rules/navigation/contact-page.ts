import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "nav-contact-page",
  title: "Contact Page",
  category: "navigation",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Visitors should be able to find a way to contact you from any page — usually a Contact link in the navigation or footer.",
  recommendation:
    "Add a clearly labelled Contact link (or mailto:) to the main navigation or footer.",
  evaluate(ctx) {
    const $ = ctx.$;
    const matches: string[] = [];
    $("a[href]").each((_, el) => {
      const href = ($(el).attr("href") ?? "").toLowerCase();
      const text = $(el).text().trim().toLowerCase();
      if (
        href.startsWith("mailto:") ||
        /contact|support|get in touch|kontakt/.test(href) ||
        /contact|support|get in touch/.test(text)
      ) {
        matches.push(($(el).attr("href") ?? "").slice(0, 120));
      }
    });
    if (matches.length > 0) {
      return passed(
        `Found ${matches.length} contact link(s).`,
        [...new Set(matches)].slice(0, 3),
      );
    }
    return failed("No contact link (or mailto:) was found on the page.");
  },
});
