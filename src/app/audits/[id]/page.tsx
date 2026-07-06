import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { XCircle } from "lucide-react";
import { getAudit, getReport, getScreenshots, getSettings } from "@/lib/db";
import { ProgressView } from "@/components/progress-view";
import { ReportView } from "@/components/report/report-view";
import { Button } from "@/components/ui/button";
import { hostnameOf } from "@/lib/score";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const audit = await getAudit(id).catch(() => null);
  return {
    title: audit ? `Report — ${hostnameOf(audit.url)}` : "Audit",
  };
}

export default async function AuditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const audit = await getAudit(id);
  if (!audit) notFound();

  if (audit.status === "pending" || audit.status === "running") {
    return <ProgressView auditId={audit.id} url={audit.url} />;
  }

  if (audit.status === "failed") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 pt-28 text-center">
        <XCircle className="size-10 text-destructive" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          Audit failed
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {audit.error ??
            "The website could not be audited. It may be offline or blocking automated tools."}
        </p>
        <div className="mt-6 flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard">Dashboard</Link>
          </Button>
          <Button asChild>
            <Link href="/">Try another URL</Link>
          </Button>
        </div>
      </div>
    );
  }

  const [report, screenshots, settings] = await Promise.all([
    getReport(audit.id),
    getScreenshots(audit.id),
    getSettings(),
  ]);
  if (!report) {
    return (
      <div className="mx-auto max-w-md px-6 pt-28 text-center text-sm text-muted-foreground">
        This audit completed but its report could not be loaded.
      </div>
    );
  }

  return (
    <ReportView
      audit={audit}
      report={report}
      screenshots={screenshots}
      defaultDevice={settings.defaultDeviceTab}
    />
  );
}
