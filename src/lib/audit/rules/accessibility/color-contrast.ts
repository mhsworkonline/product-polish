import { defineRule } from "../define";
import { axeBackedOutcome } from "../axe-helpers";

export const rule = defineRule({
  id: "a11y-color-contrast",
  title: "Color Contrast",
  category: "accessibility",
  severity: "serious",
  impact: "high",
  effort: "low",
  description:
    "Text must have sufficient contrast against its background (WCAG AA: 4.5:1 for normal text) to stay readable for everyone.",
  recommendation:
    "Darken text or lighten backgrounds until each combination passes WCAG AA. Check hover and disabled states too.",
  evaluate(ctx) {
    return axeBackedOutcome(
      ctx,
      ["color-contrast"],
      "All scanned text meets WCAG AA contrast requirements.",
    );
  },
});
