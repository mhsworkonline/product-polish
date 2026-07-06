import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Info,
  XCircle,
} from "lucide-react";
import type { RuleResult } from "@/lib/audit/types";
import { CATEGORY_LABELS } from "@/lib/audit/types";

const SEVERITY_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const;
const IMPACT_ORDER = { high: 0, medium: 1, low: 2 } as const;
const EFFORT_ORDER = { low: 0, medium: 1, high: 2 } as const;

/** Failed/partial results sorted into a fix-first priority order. */
export function prioritize(results: RuleResult[]): RuleResult[] {
  return [...results].sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] ||
      EFFORT_ORDER[a.effort] - EFFORT_ORDER[b.effort],
  );
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-red-50 text-red-700 border-red-200",
  serious: "bg-orange-50 text-orange-700 border-orange-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  minor: "bg-slate-50 text-slate-600 border-slate-200",
};

export function FindingCard({
  result,
  rank,
}: {
  result: RuleResult;
  rank?: number;
}) {
  const isIssue = result.status === "failed" || result.status === "partial";
  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {rank !== undefined && (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
              {rank}
            </span>
          )}
          <StatusIcon status={result.status} />
          <h3 className="text-sm font-semibold">{result.title}</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{CATEGORY_LABELS[result.category]}</Badge>
          {isIssue && (
            <Badge variant="outline" className={SEVERITY_BADGE[result.severity]}>
              {result.severity}
            </Badge>
          )}
        </div>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
        {result.details}
      </p>

      {result.evidence.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg bg-muted/60 p-3 font-mono text-xs text-muted-foreground">
          {result.evidence.map((e, i) => (
            <li key={i} className="break-all">
              {e}
            </li>
          ))}
        </ul>
      )}

      {isIssue && (
        <div className="mt-3 rounded-lg border border-border bg-background p-3">
          <div className="text-xs font-semibold text-foreground">
            Recommendation
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {result.recommendation}
          </p>
          <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
            <span>
              Impact: <strong className="text-foreground">{result.impact}</strong>
            </span>
            <span>
              Effort: <strong className="text-foreground">{result.effort}</strong>
            </span>
          </div>
        </div>
      )}
    </article>
  );
}

export function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "passed":
      return <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="Passed" />;
    case "failed":
      return <XCircle className="size-4 shrink-0 text-red-600" aria-label="Failed" />;
    case "partial":
      return <AlertTriangle className="size-4 shrink-0 text-amber-600" aria-label="Partially passed" />;
    case "not_supported":
      return <CircleSlash className="size-4 shrink-0 text-slate-400" aria-label="Not yet supported" />;
    default:
      return <Info className="size-4 shrink-0 text-slate-400" aria-label={status} />;
  }
}
