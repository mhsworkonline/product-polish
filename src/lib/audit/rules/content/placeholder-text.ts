import { defineRule, failed, passed } from "../define";

const PLACEHOLDER_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /lorem ipsum/i, label: "Lorem ipsum" },
  { pattern: /\byour (text|title|content|headline) here\b/i, label: "“Your text here”" },
  { pattern: /\binsert [a-z ]{1,20}here\b/i, label: "“Insert … here”" },
  { pattern: /\bcoming soon\b/i, label: "“Coming soon”" },
  { pattern: /\bunder construction\b/i, label: "“Under construction”" },
  { pattern: /\{\{\s*[\w.]+\s*\}\}/, label: "Unrendered {{template}} variable" },
  { pattern: /\bTODO\b|\bFIXME\b/, label: "TODO/FIXME marker" },
  { pattern: /\btest test\b/i, label: "Repeated test text" },
];

export const rule = defineRule({
  id: "content-placeholder",
  title: "Placeholder Text Detection",
  category: "content",
  severity: "serious",
  impact: "high",
  effort: "low",
  description:
    "Leftover placeholder copy (lorem ipsum, “coming soon”, unrendered template variables) makes a site look unfinished.",
  recommendation:
    "Replace every placeholder with final copy before launch; search your codebase for lorem, TODO and template braces.",
  evaluate(ctx) {
    const text = ctx.page.bodyText || ctx.$("body").text();
    const hits: string[] = [];
    for (const { pattern, label } of PLACEHOLDER_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        const idx = match.index ?? 0;
        const snippet = text.slice(Math.max(0, idx - 30), idx + 50).replace(/\s+/g, " ").trim();
        hits.push(`${label}: “…${snippet}…”`);
      }
    }
    if (hits.length === 0) {
      return passed("No placeholder or unfinished copy was detected.");
    }
    return failed(`${hits.length} placeholder pattern(s) detected.`, hits.slice(0, 6));
  },
});
