import type { AuditRule, RuleOutcome } from "../types";

/** Identity helper so every rule file gets full type inference/checking. */
export function defineRule(rule: AuditRule): AuditRule {
  return rule;
}

export function passed(details: string, evidence?: string[]): RuleOutcome {
  return { status: "passed", details, evidence };
}

export function failed(
  details: string,
  evidence?: string[],
  score = 0,
): RuleOutcome {
  return { status: "failed", details, evidence, score };
}

export function partial(
  score: number,
  details: string,
  evidence?: string[],
): RuleOutcome {
  return { status: "partial", score, details, evidence };
}

export function skipped(details: string): RuleOutcome {
  return { status: "skipped", details };
}

export function notSupported(details: string): RuleOutcome {
  return { status: "not_supported", details };
}

export function collectorError(details: string): RuleOutcome {
  return { status: "error", details };
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1_024) return `${Math.round(bytes / 1_024)} KB`;
  return `${bytes} B`;
}

export function formatMs(ms: number): string {
  return ms >= 1_000 ? `${(ms / 1_000).toFixed(1)} s` : `${ms} ms`;
}
