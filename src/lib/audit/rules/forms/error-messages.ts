import { defineRule, partial, passed, skipped } from "../define";

export const rule = defineRule({
  id: "forms-error-messages",
  title: "Error Messages",
  category: "forms",
  severity: "moderate",
  impact: "medium",
  effort: "medium",
  description:
    "Forms should announce validation errors accessibly — via role=\"alert\", aria-live regions or aria-describedby on fields.",
  recommendation:
    "Render errors next to the offending field, link them with aria-describedby and announce them with role=\"alert\".",
  evaluate(ctx) {
    const $ = ctx.$;
    const forms = $("form").filter(
      (_, f) => $(f).find("input, textarea, select").length > 0,
    );
    if (forms.length === 0) {
      return skipped("No forms with input fields were found on this page.");
    }
    const hasAlertInfra =
      $('[role="alert"], [aria-live]').length > 0 ||
      forms.find("[aria-describedby], [aria-invalid], [aria-errormessage]").length > 0;
    if (hasAlertInfra) {
      return passed(
        "Accessible error-message infrastructure (role=\"alert\", aria-live or aria-describedby) is present.",
      );
    }
    return partial(
      50,
      "No accessible error-message markup was found in the initial HTML. This is a static check — errors rendered only after submission cannot be verified.",
    );
  },
});
