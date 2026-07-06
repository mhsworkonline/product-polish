import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Clock,
  Download,
  ExternalLink,
  ListChecks,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScoreGauge } from "./score-gauge";
import { CategoryChart } from "./category-chart";
import { FindingCard, prioritize, StatusIcon } from "./findings";
import { ScreenshotTabs } from "./screenshots";
import type { AuditRow, ReportRow, ScreenshotRow } from "@/lib/db";
import type { RuleResult, Verdict } from "@/lib/audit/types";
import { formatDate, hostnameOf, VERDICT_STYLES } from "@/lib/score";

export function ReportView({
  audit,
  report,
  screenshots,
  defaultDevice,
}: {
  audit: AuditRow;
  report: ReportRow;
  screenshots: ScreenshotRow[];
  defaultDevice?: "desktop" | "tablet" | "mobile";
}) {
  const results = report.results;
  const verdict: Verdict | undefined = report.metadata?.verdict;
  const critical = prioritize(
    results.filter(
      (r) => (r.status === "failed" || r.status === "partial") && r.severity === "critical",
    ),
  );
  const warnings = prioritize(
    results.filter(
      (r) => (r.status === "failed" || r.status === "partial") && r.severity !== "critical",
    ),
  );
  const passed = results.filter((r) => r.status === "passed");
  const notSupported = results.filter((r) => r.status === "not_supported");
  const skippedOrErrored = results.filter(
    (r) => r.status === "skipped" || r.status === "error",
  );
  const issues = [...critical, ...warnings];
  const score = audit.overall_score ?? 0;
  const degraded = report.metadata?.degraded ?? [];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-3.5" aria-hidden />
            Audited {formatDate(audit.created_at)}
            {audit.duration_ms !== null && (
              <> · {(audit.duration_ms / 1000).toFixed(0)}s</>
            )}
          </div>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">
            {hostnameOf(audit.url)}
          </h1>
          <a
            href={audit.final_url ?? audit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <span className="max-w-md truncate">{audit.final_url ?? audit.url}</span>
            <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          </a>
        </div>
        <Button asChild>
          <a href={`/api/audits/${audit.id}/pdf`}>
            <Download className="size-4" aria-hidden />
            Download PDF
          </a>
        </Button>
      </div>

      {degraded.length > 0 && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>Partial audit:</strong> {degraded.join(" ")}
        </div>
      )}

      {/* Score hero */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-10 py-6">
          <ScoreGauge score={score} />
          {verdict && (
            <Badge
              variant="outline"
              className={`${VERDICT_STYLES[verdict.level].className} px-3 py-1 text-sm`}
            >
              {verdict.label}
            </Badge>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-sm font-semibold">Category scores</h2>
          <CategoryChart scores={audit.category_scores ?? []} />
        </div>
      </div>

      {/* Verdict summary */}
      {verdict && (
        <div className="mt-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-sm font-semibold">Overall verdict</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {verdict.summary}
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <SummaryStat
              icon={<XCircle className="size-4 text-red-600" aria-hidden />}
              label={`${critical.length} critical`}
            />
            <SummaryStat
              icon={<AlertTriangle className="size-4 text-amber-600" aria-hidden />}
              label={`${warnings.length} warnings`}
            />
            <SummaryStat
              icon={<CheckCircle2 className="size-4 text-emerald-600" aria-hidden />}
              label={`${passed.length} passed`}
            />
            {notSupported.length > 0 && (
              <SummaryStat
                icon={<CircleSlash className="size-4 text-slate-400" aria-hidden />}
                label={`${notSupported.length} not yet supported`}
              />
            )}
          </div>
        </div>
      )}

      {/* Screenshots */}
      <section className="mt-8">
        <h2 className="mb-3 text-base font-semibold tracking-tight">
          Screenshots
        </h2>
        <ScreenshotTabs screenshots={screenshots} defaultDevice={defaultDevice} />
      </section>

      {/* Findings */}
      <section className="mt-10">
        <h2 className="mb-3 text-base font-semibold tracking-tight">Findings</h2>
        <Tabs defaultValue={issues.length > 0 ? "issues" : "passed"}>
          <TabsList>
            <TabsTrigger value="issues">
              Issues ({issues.length})
            </TabsTrigger>
            <TabsTrigger value="passed">Passed ({passed.length})</TabsTrigger>
            <TabsTrigger value="other">
              Other ({notSupported.length + skippedOrErrored.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="issues" className="space-y-3">
            {issues.length === 0 ? (
              <EmptyNote text="No issues found — excellent!" />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  Sorted by priority: severity first, then user impact, then
                  lowest fix effort.
                </p>
                {issues.map((r, i) => (
                  <FindingCard key={r.id} result={r} rank={i + 1} />
                ))}
              </>
            )}
          </TabsContent>

          <TabsContent value="passed" className="space-y-3">
            {passed.length === 0 ? (
              <EmptyNote text="No checks passed." />
            ) : (
              passed.map((r) => <FindingCard key={r.id} result={r} />)
            )}
          </TabsContent>

          <TabsContent value="other" className="space-y-3">
            {notSupported.length + skippedOrErrored.length === 0 ? (
              <EmptyNote text="Every check ran and produced a verdict." />
            ) : (
              [...notSupported, ...skippedOrErrored].map((r) => (
                <FindingCard key={r.id} result={r} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </section>

      {/* Launch checklist */}
      <section className="mt-10">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold tracking-tight">
          <ListChecks className="size-4 text-primary" aria-hidden />
          Launch checklist
        </h2>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border">
            {buildChecklist(results).map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                <StatusIcon status={item.status} />
                <span className="text-sm">{item.title}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {item.note}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Separator className="my-10" />
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <p className="text-xs text-muted-foreground">
          Generated deterministically by Product Polish — Lighthouse, axe-core
          and Playwright. No AI involved.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
          <Button asChild>
            <a href={`/api/audits/${audit.id}/pdf`}>
              <Download className="size-4" aria-hidden />
              Download PDF
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

function SummaryStat({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      {icon}
      {label}
    </span>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-border bg-card px-5 py-8 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}

/** Critical + serious checks become the go/no-go launch checklist. */
function buildChecklist(results: RuleResult[]) {
  return results
    .filter((r) => r.severity === "critical" || r.severity === "serious")
    .filter((r) => r.status !== "skipped" && r.status !== "not_supported")
    .map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      note:
        r.status === "passed"
          ? "Done"
          : r.status === "error"
            ? "Could not verify"
            : "Fix before launch",
    }));
}
