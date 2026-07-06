import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "nav-footer",
  title: "Footer Present",
  category: "navigation",
  severity: "minor",
  impact: "low",
  effort: "low",
  description:
    "A footer anchors the page with secondary navigation, legal links and contact details users expect to find there.",
  recommendation:
    "Add a <footer> with links to key pages, legal documents and contact information.",
  evaluate(ctx) {
    if (ctx.page.hasFooter || ctx.$("footer").length > 0) {
      return passed("The page includes a footer.");
    }
    return failed("No footer element was found on the page.");
  },
});
