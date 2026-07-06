import { defineRule, failed, partial, passed } from "../define";

export const rule = defineRule({
  id: "content-headings",
  title: "Missing Headings",
  category: "content",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Pages need a single descriptive <h1> and a logical heading hierarchy for scannability, accessibility and SEO.",
  recommendation:
    "Add exactly one <h1> describing the page, and nest h2–h6 without skipping levels.",
  evaluate(ctx) {
    const $ = ctx.$;
    const levels: number[] = [];
    $("h1, h2, h3, h4, h5, h6").each((_, el) => {
      const tag = (el as { tagName?: string }).tagName ?? "";
      const level = Number(tag.replace(/[^1-6]/g, ""));
      if (level >= 1 && level <= 6) levels.push(level);
    });
    const h1Count = levels.filter((l) => l === 1).length;

    if (levels.length === 0) return failed("The page contains no headings at all.");
    if (h1Count === 0) {
      return failed(`The page has ${levels.length} heading(s) but no <h1>.`);
    }

    const issues: string[] = [];
    if (h1Count > 1) issues.push(`${h1Count} <h1> elements (expected exactly one)`);
    let prev = 0;
    for (const level of levels) {
      if (prev > 0 && level > prev + 1) {
        issues.push(`heading level jumps from h${prev} to h${level}`);
        break;
      }
      prev = level;
    }
    if (issues.length > 0) {
      return partial(50, `Headings exist but the hierarchy has issues: ${issues.join("; ")}.`);
    }
    return passed(
      `Single <h1> with a clean hierarchy across ${levels.length} heading(s).`,
    );
  },
});
