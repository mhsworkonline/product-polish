/**
 * Score calculator. Category scores are severity-weighted averages of rule
 * scores; the overall score is a weighted average of category scores, with
 * weights renormalized over categories that actually produced a score.
 * Rules with status skipped / not_supported / error never affect scores.
 */
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type Category,
  type CategoryScore,
  type RuleResult,
  type Severity,
  type Verdict,
} from "./types";

export const CATEGORY_WEIGHTS: Record<Category, number> = {
  performance: 18,
  accessibility: 18,
  ux: 12,
  navigation: 10,
  forms: 8,
  responsive: 10,
  visual: 6,
  trust: 11,
  content: 7,
};

const SEVERITY_WEIGHTS: Record<Severity, number> = {
  critical: 4,
  serious: 3,
  moderate: 2,
  minor: 1,
};

const SCOREABLE = new Set(["passed", "failed", "partial"]);

export function calculateCategoryScores(results: RuleResult[]): CategoryScore[] {
  return CATEGORIES.map((category) => {
    const inCategory = results.filter((r) => r.category === category);
    const scoreable = inCategory.filter((r) => SCOREABLE.has(r.status));
    let score: number | null = null;
    if (scoreable.length > 0) {
      const totalWeight = scoreable.reduce(
        (sum, r) => sum + SEVERITY_WEIGHTS[r.severity],
        0,
      );
      const weighted = scoreable.reduce(
        (sum, r) => sum + SEVERITY_WEIGHTS[r.severity] * r.score,
        0,
      );
      score = Math.round(weighted / totalWeight);
    }
    return {
      category,
      label: CATEGORY_LABELS[category],
      score,
      weight: CATEGORY_WEIGHTS[category],
      passed: scoreable.filter((r) => r.status === "passed").length,
      failed: scoreable.filter((r) => r.status !== "passed").length,
      total: scoreable.length,
    };
  });
}

export function calculateOverallScore(categoryScores: CategoryScore[]): number {
  const scored = categoryScores.filter((c) => c.score !== null);
  if (scored.length === 0) return 0;
  const totalWeight = scored.reduce((sum, c) => sum + c.weight, 0);
  const weighted = scored.reduce(
    (sum, c) => sum + c.weight * (c.score as number),
    0,
  );
  return Math.round(weighted / totalWeight);
}

export function deriveVerdict(
  overall: number,
  results: RuleResult[],
): Verdict {
  const criticalFailures = results.filter(
    (r) => r.severity === "critical" && (r.status === "failed" || r.status === "partial"),
  ).length;

  if (overall >= 85 && criticalFailures === 0) {
    return {
      level: "ready",
      label: "Ready to Launch",
      summary:
        "This site meets the quality bar across every audited category. Ship it — then keep an eye on the remaining minor items.",
    };
  }
  if (overall >= 70 && criticalFailures <= 1) {
    return {
      level: "nearly-ready",
      label: "Nearly Ready",
      summary:
        "The site is close to launch quality. Resolve the critical and serious findings below and it will be ready.",
    };
  }
  if (overall >= 50) {
    return {
      level: "needs-work",
      label: "Needs Work",
      summary:
        "Several important issues would hurt real users. Work through the priority list before launching.",
    };
  }
  return {
    level: "not-ready",
    label: "Not Ready",
    summary:
      "The site has substantial quality problems across multiple categories. Address the critical findings first — they have the highest user impact.",
  };
}
