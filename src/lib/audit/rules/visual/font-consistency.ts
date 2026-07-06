import { defineRule, collectorError, failed, partial, passed } from "../define";

export const rule = defineRule({
  id: "visual-font-consistency",
  title: "Font Consistency",
  category: "visual",
  severity: "minor",
  impact: "low",
  effort: "low",
  description:
    "Professional sites use a small, deliberate set of typefaces. Many different font families make a page feel inconsistent.",
  recommendation:
    "Standardize on one or two font families (e.g. one for headings, one for body) defined in a single design token.",
  evaluate(ctx) {
    const fonts = ctx.page.fontFamilies;
    if (fonts.length === 0) {
      return collectorError("Rendered font families could not be measured.");
    }
    const details = `${fonts.length} font familie(s) in use: ${fonts.slice(0, 6).join(", ")}${fonts.length > 6 ? "…" : ""}.`;
    if (fonts.length <= 3) return passed(details);
    if (fonts.length <= 5) return partial(50, details);
    return failed(details);
  },
});
