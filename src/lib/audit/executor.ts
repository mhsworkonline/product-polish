/**
 * Rule executor: runs every registered rule against the collected context.
 * Rules are pure and synchronous; a throwing rule becomes an `error` result
 * instead of aborting the audit.
 */
import { RULES } from "./rules";
import type { AuditContext, RuleResult } from "./types";
import { log } from "./logger";

export function executeRules(ctx: AuditContext): RuleResult[] {
  return RULES.map((rule) => {
    try {
      const outcome = rule.evaluate(ctx);
      const score =
        outcome.score ??
        (outcome.status === "passed" ? 100 : outcome.status === "failed" ? 0 : 0);
      return {
        id: rule.id,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        status: outcome.status,
        passed: outcome.status === "passed",
        score: Math.max(0, Math.min(100, Math.round(score))),
        description: rule.description,
        recommendation: rule.recommendation,
        impact: rule.impact,
        effort: rule.effort,
        details: outcome.details,
        evidence: outcome.evidence ?? [],
      };
    } catch (err) {
      log.error(`rule ${rule.id} threw`, err);
      return {
        id: rule.id,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        status: "error" as const,
        passed: false,
        score: 0,
        description: rule.description,
        recommendation: rule.recommendation,
        impact: rule.impact,
        effort: rule.effort,
        details: `This check failed to run: ${err instanceof Error ? err.message : String(err)}`,
        evidence: [],
      };
    }
  });
}
