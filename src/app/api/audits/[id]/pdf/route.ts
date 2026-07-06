/** GET /api/audits/[id]/pdf — download the professional PDF report. */
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getAudit, getReport, getScreenshots } from "@/lib/db";
import { ReportPdf } from "@/lib/pdf/report-pdf";
import { log } from "@/lib/audit/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  try {
    const audit = await getAudit(id);
    if (!audit || audit.status !== "completed") {
      return NextResponse.json(
        { error: "No completed audit found for this id." },
        { status: 404 },
      );
    }
    const [report, screenshots] = await Promise.all([
      getReport(id),
      getScreenshots(id),
    ]);
    if (!report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    // Called as a plain function so the result is the <Document> element
    // renderToBuffer expects.
    const buffer = await renderToBuffer(
      ReportPdf({ audit, report, screenshots }),
    );

    const hostname = (() => {
      try {
        return new URL(audit.url).hostname.replace(/[^a-z0-9.-]/gi, "");
      } catch {
        return "site";
      }
    })();
    const date = new Date(audit.created_at).toISOString().slice(0, 10);

    return new Response(new Uint8Array(buffer), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="product-polish-${hostname}-${date}.pdf"`,
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    log.error("pdf generation failed", err);
    return NextResponse.json(
      { error: "The PDF could not be generated." },
      { status: 500 },
    );
  }
}
