import type { AuditRule } from "../../types";
import { defineRule, collectorError, failed, passed } from "../define";

/**
 * Factory for the three responsive-design rules. Each verifies that the page
 * rendered and was captured at the given viewport without horizontal
 * overflow (the classic "page wider than the screen" defect).
 */
export function makeViewportRule(
  device: "desktop" | "tablet" | "mobile",
  label: string,
  size: string,
): AuditRule {
  return defineRule({
    id: `responsive-${device}`,
    title: `${label} Rendering`,
    category: "responsive",
    severity: device === "mobile" ? "serious" : "moderate",
    impact: device === "mobile" ? "high" : "medium",
    effort: "medium",
    description: `The page is rendered and screenshotted at a ${label.toLowerCase()} viewport (${size}) and checked for horizontal overflow.`,
    recommendation:
      "Use responsive units and media queries; find overflowing elements with CSS outline debugging and constrain them with max-width: 100%.",
    evaluate(ctx) {
      const vp = ctx.viewports.find((v) => v.device === device);
      if (!vp || !vp.captured) {
        return collectorError(
          `The ${label.toLowerCase()} screenshot could not be captured.`,
        );
      }
      if (vp.horizontalOverflow) {
        return failed(
          `At ${size}, the page overflows horizontally — users must scroll sideways.`,
        );
      }
      return passed(`Renders cleanly at ${size} with no horizontal overflow.`);
    },
  });
}
