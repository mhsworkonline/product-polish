import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Globe, Plus } from "lucide-react";
import { listAudits } from "@/lib/db";
import { cleanupOldScreenshots } from "@/lib/audit/cleanup";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDate,
  hostnameOf,
  scoreColor,
  VERDICT_STYLES,
} from "@/lib/score";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Opportunistic retention enforcement (throttled internally).
  void cleanupOldScreenshots().catch(() => undefined);
  const audits = await listAudits(50);
  const completed = audits.filter((a) => a.status === "completed");
  const avgScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((s, a) => s + (a.overall_score ?? 0), 0) /
            completed.length,
        )
      : null;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your previous audits and reports.
          </p>
        </div>
        <Button asChild>
          <Link href="/">
            <Plus className="size-4" aria-hidden />
            New Audit
          </Link>
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total audits" value={String(audits.length)} />
        <StatCard
          label="Average score"
          value={avgScore === null ? "—" : `${avgScore}`}
          valueColor={avgScore === null ? undefined : scoreColor(avgScore)}
        />
        <StatCard
          label="Sites ready to launch"
          value={String(completed.filter((a) => a.verdict === "ready").length)}
        />
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
        {audits.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Globe className="size-8 text-muted-foreground/50" aria-hidden />
            <h2 className="mt-4 text-sm font-semibold">No audits yet</h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Run your first audit to see scores, findings and screenshots here.
            </p>
            <Button asChild className="mt-5">
              <Link href="/">Start your first audit</Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Website</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead>Verdict</TableHead>
                <TableHead aria-label="Open" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {audits.map((audit) => (
                <TableRow key={audit.id}>
                  <TableCell>
                    <Link
                      href={`/audits/${audit.id}`}
                      className="font-medium hover:underline"
                    >
                      {hostnameOf(audit.url)}
                    </Link>
                    <div className="max-w-60 truncate text-xs text-muted-foreground">
                      {audit.page_title ?? audit.url}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(audit.created_at)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={audit.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {audit.overall_score !== null ? (
                      <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ color: scoreColor(audit.overall_score) }}
                      >
                        {audit.overall_score}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {audit.verdict ? (
                      <Badge
                        variant="outline"
                        className={VERDICT_STYLES[audit.verdict].className}
                      >
                        {VERDICT_STYLES[audit.verdict].label}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/audits/${audit.id}`}
                      aria-label={`Open audit of ${hostnameOf(audit.url)}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ArrowUpRight className="size-4" aria-hidden />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div
        className="mt-1 text-2xl font-semibold tabular-nums"
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    running: "bg-teal-50 text-teal-700 border-teal-200",
    pending: "bg-slate-50 text-slate-600 border-slate-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <Badge variant="outline" className={styles[status] ?? ""}>
      {status}
    </Badge>
  );
}
