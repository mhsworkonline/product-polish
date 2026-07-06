import { defineRule, failed, passed, partial } from "../define";
import { findViolations } from "../axe-helpers";

export const rule = defineRule({
  id: "a11y-keyboard",
  title: "Keyboard Navigation",
  category: "accessibility",
  severity: "serious",
  impact: "high",
  effort: "medium",
  description:
    "Users must be able to reach interactive elements with the Tab key. The audit presses Tab ten times and tracks focus movement.",
  recommendation:
    "Ensure interactive elements are native (or have tabindex), keep a visible focus outline and remove positive tabindex values.",
  evaluate(ctx) {
    const { keyboardStops, keyboardTrap } = ctx.page;
    const tabindexIssues = findViolations(ctx, ["tabindex", "focus-order-semantics"]);
    if (keyboardTrap) {
      return failed(
        "Focus appears trapped: pressing Tab repeatedly never leaves the same element.",
      );
    }
    if (keyboardStops === 0) {
      return failed(
        "Pressing Tab ten times never moved focus to any interactive element.",
      );
    }
    if (tabindexIssues.length > 0) {
      return partial(
        50,
        `Focus moves (${keyboardStops} stops reached), but ${tabindexIssues.reduce((s, v) => s + v.nodes, 0)} element(s) misuse tabindex.`,
        tabindexIssues.flatMap((v) => v.sampleTargets).slice(0, 5),
      );
    }
    return passed(
      `Keyboard focus reached ${keyboardStops} distinct element(s) with no traps detected.`,
    );
  },
});
