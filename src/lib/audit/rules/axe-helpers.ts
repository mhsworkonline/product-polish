import type { AuditContext, AxeViolation, RuleOutcome } from "../types";
import { collectorError, failed, passed } from "./define";

/** Finds axe violations matching any of the given rule ids. */
export function findViolations(
  ctx: AuditContext,
  ids: string[],
): AxeViolation[] {
  return ctx.axe.violations.filter((v) => ids.includes(v.id));
}

/**
 * Standard outcome for a rule backed entirely by axe-core: error when the
 * scan failed, fail with evidence when matching violations exist, else pass.
 */
export function axeBackedOutcome(
  ctx: AuditContext,
  ids: string[],
  passDetails: string,
): RuleOutcome {
  if (!ctx.axe.ok) {
    return collectorError(
      `The axe-core scan did not complete${ctx.axe.error ? `: ${ctx.axe.error}` : "."}`,
    );
  }
  const violations = findViolations(ctx, ids);
  if (violations.length === 0) return passed(passDetails);
  const nodes = violations.reduce((sum, v) => sum + v.nodes, 0);
  return failed(
    `${nodes} element(s) failed: ${violations.map((v) => v.help).join("; ")}.`,
    violations.flatMap((v) => v.sampleTargets).slice(0, 8),
  );
}
