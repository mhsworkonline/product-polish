import { defineRule, failed, passed, skipped } from "../define";

export const rule = defineRule({
  id: "ux-broken-navigation",
  title: "Broken Navigation",
  category: "ux",
  severity: "critical",
  impact: "high",
  effort: "low",
  description:
    "Links in the main navigation must work — a broken menu item is one of the fastest ways to lose a visitor's trust.",
  recommendation:
    "Fix or remove navigation links that return errors, and add redirects for moved pages.",
  evaluate(ctx) {
    const navLinks = ctx.links.checked.filter((l) => l.inNav);
    if (navLinks.length === 0) {
      return skipped("No internal navigation links were found to verify.");
    }
    const broken = navLinks.filter((l) => !l.ok);
    if (broken.length === 0) {
      return passed(`All ${navLinks.length} navigation link(s) resolve correctly.`);
    }
    return failed(
      `${broken.length} of ${navLinks.length} navigation link(s) are broken.`,
      broken.map((l) => `${l.status || l.error || "error"} — ${l.url}`).slice(0, 8),
    );
  },
});
