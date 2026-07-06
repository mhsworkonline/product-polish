import { defineRule, notSupported } from "../define";

export const rule = defineRule({
  id: "ux-empty-states",
  title: "Empty States",
  category: "ux",
  severity: "minor",
  impact: "low",
  effort: "medium",
  description:
    "Lists and dashboards should show helpful guidance when there is no data yet, instead of a blank area.",
  recommendation:
    "Design an empty state (illustration + next-step hint) for every list, table or dashboard widget.",
  evaluate() {
    return notSupported(
      "Detecting empty-state handling requires exercising the app with and without data, which a single-page audit cannot do. Not Yet Supported.",
    );
  },
});
