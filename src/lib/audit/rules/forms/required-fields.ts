import { defineRule, failed, passed, skipped } from "../define";

export const rule = defineRule({
  id: "forms-required-fields",
  title: "Required Fields",
  category: "forms",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Forms should mark mandatory inputs with the required attribute so browsers and assistive tech can enforce and announce them.",
  recommendation:
    "Add required (or aria-required) to mandatory inputs and mark them visually, e.g. with an asterisk.",
  evaluate(ctx) {
    const $ = ctx.$;
    const forms = $("form").filter(
      (_, f) => $(f).find("input, textarea, select").length > 0,
    );
    if (forms.length === 0) {
      return skipped("No forms with input fields were found on this page.");
    }
    const inputs = forms.find("input, textarea, select").not('[type="hidden"]');
    const required = inputs.filter(
      (_, el) =>
        $(el).attr("required") !== undefined ||
        $(el).attr("aria-required") === "true",
    );
    if (required.length > 0) {
      return passed(
        `${required.length} of ${inputs.length} form field(s) are marked required.`,
      );
    }
    return failed(
      `Found ${forms.length} form(s) with ${inputs.length} field(s), but none are marked required — browsers cannot prevent empty submissions.`,
    );
  },
});
