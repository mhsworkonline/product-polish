import { defineRule, failed, passed } from "../define";

export const rule = defineRule({
  id: "a11y-title",
  title: "Missing Title",
  category: "accessibility",
  severity: "serious",
  impact: "medium",
  effort: "low",
  description:
    "The document <title> identifies the page in browser tabs, bookmarks, screen readers and search results.",
  recommendation:
    "Add a unique, descriptive <title> (roughly 50–60 characters) that names the page and the site.",
  evaluate(ctx) {
    const title = ctx.$("head title").first().text().trim();
    if (!title) return failed("The page has no <title> element.");
    if (title.length < 4) {
      return failed(`The page title "${title}" is too short to be meaningful.`);
    }
    return passed(`Page title present: "${title.slice(0, 80)}".`);
  },
});
