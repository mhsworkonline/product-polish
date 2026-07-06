/** GET /api/audits/[id] — poll audit status/progress. */
import { NextResponse } from "next/server";
import { getAudit } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  try {
    const audit = await getAudit(id);
    if (!audit) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }
    return NextResponse.json({
      id: audit.id,
      url: audit.url,
      status: audit.status,
      currentStep: audit.current_step,
      progress: audit.progress,
      error: audit.error,
      overallScore: audit.overall_score,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load audit status." },
      { status: 500 },
    );
  }
}
