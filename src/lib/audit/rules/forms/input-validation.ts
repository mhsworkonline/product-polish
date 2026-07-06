import { defineRule, failed, partial, passed, skipped } from "../define";

export const rule = defineRule({
  id: "forms-validation",
  title: "Input Validation",
  category: "forms",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Inputs should use constraint attributes (type=\"email\", pattern, minlength…) so invalid data is caught before submission.",
  recommendation:
    "Use semantic input types (email, tel, url, number) and constraint attributes instead of type=\"text\" for structured data.",
  evaluate(ctx) {
    const $ = ctx.$;
    const forms = $("form").filter(
      (_, f) => $(f).find("input, textarea, select").length > 0,
    );
    if (forms.length === 0) {
      return skipped("No forms with input fields were found on this page.");
    }
    const inputs = forms.find("input").not('[type="hidden"]');
    if (inputs.length === 0) {
      return skipped("Forms exist but contain no text inputs to validate.");
    }
    const validated = inputs.filter((_, el) => {
      const $el = $(el);
      const type = ($el.attr("type") ?? "text").toLowerCase();
      return (
        ["email", "tel", "url", "number", "date"].includes(type) ||
        $el.attr("pattern") !== undefined ||
        $el.attr("minlength") !== undefined ||
        $el.attr("maxlength") !== undefined ||
        $el.attr("min") !== undefined ||
        $el.attr("max") !== undefined
      );
    });
    const noValidate = forms.filter((_, f) => $(f).attr("novalidate") !== undefined);
    if (noValidate.length === forms.length && validated.length === 0) {
      return failed(
        "All forms disable browser validation (novalidate) and no constraint attributes were found.",
      );
    }
    if (validated.length > 0) {
      return passed(
        `${validated.length} of ${inputs.length} input(s) use HTML validation constraints.`,
      );
    }
    return partial(
      50,
      `None of the ${inputs.length} input(s) declare validation constraints; validation may exist only in JavaScript.`,
    );
  },
});
