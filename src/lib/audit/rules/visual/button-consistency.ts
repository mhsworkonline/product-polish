import { defineRule, failed, partial, passed, skipped } from "../define";

export const rule = defineRule({
  id: "visual-button-consistency",
  title: "Button Consistency",
  category: "visual",
  severity: "minor",
  impact: "low",
  effort: "low",
  description:
    "Buttons across a page should share the same shape. Many different corner radii suggest ad-hoc styling instead of a design system.",
  recommendation:
    "Define button styles once (a shared component or CSS class) so every button uses the same border radius and padding.",
  evaluate(ctx) {
    const radii = ctx.page.buttonRadii;
    if (radii.length === 0) {
      return skipped("No buttons were found to compare.");
    }
    const details = `${radii.length} distinct button corner style(s): ${radii.slice(0, 5).join(", ")}${radii.length > 5 ? "…" : ""}.`;
    if (radii.length <= 2) return passed(details);
    if (radii.length <= 4) return partial(50, details);
    return failed(details);
  },
});
