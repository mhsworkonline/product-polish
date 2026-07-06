/**
 * Audit runner: bridges the pure audit engine to persistence. Starts audits
 * as tracked background jobs inside the Next.js server process, streams
 * progress into the pp_audits row (the UI polls that row), uploads
 * screenshots to Supabase Storage and stores the final report.
 */
import "server-only";
import {
  createAudit,
  getDb,
  saveReport,
  saveScreenshotRow,
  updateAudit,
  SCREENSHOT_BUCKET,
  type AuditRow,
} from "@/lib/db";
import { runAuditEngine, AUDIT_BUDGET_MS } from "./engine";
import { cleanupOldScreenshots } from "./cleanup";
import { log } from "./logger";
import type { ViewportResult } from "./types";

// Survives dev-server module reloads so a job can't be started twice.
const globalJobs = globalThis as unknown as {
  __ppRunningAudits?: Set<string>;
};
const runningAudits = (globalJobs.__ppRunningAudits ??= new Set<string>());

/** Creates the audit row and launches the job without awaiting it. */
export async function startAudit(url: string): Promise<AuditRow> {
  const audit = await createAudit(url);
  runningAudits.add(audit.id);
  void executeAuditJob(audit.id, url)
    .catch((err) => log.error(`audit job ${audit.id} crashed`, err))
    .finally(() => runningAudits.delete(audit.id));
  // Opportunistic retention enforcement; never blocks the audit itself.
  void cleanupOldScreenshots().catch((err) =>
    log.warn("screenshot cleanup failed", err),
  );
  return audit;
}

async function executeAuditJob(auditId: string, url: string): Promise<void> {
  const startedAt = Date.now();
  const watchdog = setTimeout(() => {
    void updateAudit(auditId, {
      status: "failed",
      error: "The audit exceeded its 90-second time budget and was terminated.",
      completed_at: new Date().toISOString(),
      duration_ms: Date.now() - startedAt,
    }).catch(() => undefined);
  }, AUDIT_BUDGET_MS + 15_000);

  try {
    await updateAudit(auditId, {
      status: "running",
      current_step: "Starting audit",
      progress: 2,
    });

    // Progress writes are throttled and fire-and-forget; the audit must not
    // stall on database latency.
    let lastWrite = 0;
    const result = await runAuditEngine(url, (p) => {
      const now = Date.now();
      if (now - lastWrite < 400) return;
      lastWrite = now;
      void updateAudit(auditId, {
        current_step: p.step,
        progress: p.progress,
      }).catch(() => undefined);
    });

    if (!result.ok || !result.payload) {
      clearTimeout(watchdog);
      await updateAudit(auditId, {
        status: "failed",
        error: result.error ?? "The audit failed for an unknown reason.",
        completed_at: new Date().toISOString(),
        duration_ms: Date.now() - startedAt,
      });
      return;
    }

    await updateAudit(auditId, {
      current_step: "Saving screenshots",
      progress: 95,
    });
    await uploadScreenshots(auditId, result.screenshots ?? []);

    await updateAudit(auditId, { current_step: "Saving report", progress: 98 });
    await saveReport(auditId, result.payload);

    clearTimeout(watchdog);
    const meta = result.payload.metadata;
    await updateAudit(auditId, {
      status: "completed",
      current_step: "Completed",
      progress: 100,
      final_url: meta.finalUrl,
      page_title: meta.pageTitle,
      overall_score: result.payload.overallScore,
      category_scores: result.payload.categoryScores,
      verdict: result.payload.verdict.level,
      completed_at: new Date().toISOString(),
      duration_ms: Date.now() - startedAt,
      error: null,
    });
  } catch (err) {
    clearTimeout(watchdog);
    log.error(`audit ${auditId} failed`, err);
    await updateAudit(auditId, {
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
      completed_at: new Date().toISOString(),
      duration_ms: Date.now() - startedAt,
    }).catch(() => undefined);
  }
}

async function uploadScreenshots(
  auditId: string,
  viewports: ViewportResult[],
): Promise<void> {
  const db = getDb();
  for (const vp of viewports) {
    if (!vp.captured || !vp.screenshot) continue;
    const path = `${auditId}/${vp.device}.jpg`;
    const { error } = await db.storage
      .from(SCREENSHOT_BUCKET)
      .upload(path, vp.screenshot, { contentType: "image/jpeg", upsert: true });
    if (error) {
      log.warn(`screenshot upload failed for ${path}: ${error.message}`);
      continue;
    }
    const { data } = db.storage.from(SCREENSHOT_BUCKET).getPublicUrl(path);
    await saveScreenshotRow({
      audit_id: auditId,
      device: vp.device,
      storage_path: path,
      public_url: data.publicUrl,
      width: vp.width,
      height: vp.height,
    });
  }
}
