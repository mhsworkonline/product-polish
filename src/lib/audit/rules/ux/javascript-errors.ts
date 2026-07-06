import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "ux-js-errors",
  title: "JavaScript Errors",
  category: "ux",
  severity: "serious",
  impact: "high",
  effort: "medium",
  description:
    "Uncaught JavaScript errors in the console often mean broken functionality that users will hit.",
  recommendation:
    "Open the browser console, reproduce each error and fix the underlying code; add error monitoring before launch.",
  evaluate(ctx) {
    if (ctx.consoleErrors.length === 0) {
      return passed("No JavaScript errors were logged while loading the page.");
    }
    return failed(
      `${ctx.consoleErrors.length} JavaScript console error(s) occurred during page load.`,
      ctx.consoleErrors.slice(0, 5),
    );
  },
});
