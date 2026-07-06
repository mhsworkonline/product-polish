import { defineRule, notSupported } from "../define";

export const rule = defineRule({
  id: "ux-success-messages",
  title: "Success Messages",
  category: "ux",
  severity: "minor",
  impact: "low",
  effort: "low",
  description:
    "Actions like form submissions should confirm success with a visible message or state change.",
  recommendation:
    "Show a toast or inline confirmation after every successful user action (submit, save, subscribe).",
  evaluate() {
    return notSupported(
      "Verifying success feedback requires submitting real forms, which the audit will not do on a live site. Not Yet Supported.",
    );
  },
});
