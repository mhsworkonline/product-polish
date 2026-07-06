import { defineRule } from "../define";
import { axeBackedOutcome } from "../axe-helpers";

export const rule = defineRule({
  id: "a11y-labels",
  title: "Missing Labels",
  category: "accessibility",
  severity: "critical",
  impact: "high",
  effort: "low",
  description:
    "Form fields, buttons and links need accessible names so assistive technology can announce what they do.",
  recommendation:
    "Associate a <label> with every input, give icon-only buttons an aria-label, and ensure links have discernible text.",
  evaluate(ctx) {
    return axeBackedOutcome(
      ctx,
      [
        "label",
        "select-name",
        "aria-input-field-name",
        "button-name",
        "link-name",
        "input-button-name",
      ],
      "All interactive elements have accessible names.",
    );
  },
});
