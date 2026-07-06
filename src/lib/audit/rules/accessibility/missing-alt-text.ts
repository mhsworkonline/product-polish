import { defineRule } from "../define";
import { axeBackedOutcome } from "../axe-helpers";

export const rule = defineRule({
  id: "a11y-alt-text",
  title: "Missing Alt Text",
  category: "accessibility",
  severity: "critical",
  impact: "high",
  effort: "low",
  description:
    "Images must have alternative text so screen-reader users understand them and search engines can index them.",
  recommendation:
    'Add a descriptive alt attribute to every meaningful image; use alt="" for purely decorative images.',
  evaluate(ctx) {
    return axeBackedOutcome(
      ctx,
      ["image-alt", "input-image-alt", "area-alt", "role-img-alt"],
      "All images provide alternative text.",
    );
  },
});
