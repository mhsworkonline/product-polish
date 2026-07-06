/**
 * POST /api/audits — validate a URL and start an audit job.
 * The job runs in the background; clients poll GET /api/audits/[id].
 */
import { NextResponse } from "next/server";
import { validateUrl } from "@/lib/audit/validate";
import { startAudit } from "@/lib/audit/runner";
import { log } from "@/lib/audit/logger";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const url = typeof (body as { url?: unknown }).url === "string"
    ? ((body as { url: string }).url)
    : "";
  const validated = validateUrl(url);
  if (!validated.ok || !validated.url) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const audit = await startAudit(validated.url);
    return NextResponse.json({ id: audit.id }, { status: 201 });
  } catch (err) {
    log.error("failed to start audit", err);
    return NextResponse.json(
      { error: "The audit could not be started. Please try again." },
      { status: 500 },
    );
  }
}
