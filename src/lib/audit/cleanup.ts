/**
 * Screenshot retention: storage objects and pp_screenshots rows older than
 * the retention window (default 30 days) are deleted. Runs opportunistically
 * whenever an audit starts or the dashboard loads — cheap no-op when there
 * is nothing to delete.
 */
import "server-only";
import { getDb, getSettings, SCREENSHOT_BUCKET, type ScreenshotRow } from "@/lib/db";
import { log } from "./logger";

let lastRunAt = 0;
const MIN_INTERVAL_MS = 60 * 60 * 1000; // at most once an hour

export async function cleanupOldScreenshots(): Promise<number> {
  const now = Date.now();
  if (now - lastRunAt < MIN_INTERVAL_MS) return 0;
  lastRunAt = now;

  const settings = await getSettings();
  const cutoff = new Date(
    now - settings.screenshotRetentionDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  const db = getDb();
  const { data, error } = await db
    .from("pp_screenshots")
    .select()
    .lt("created_at", cutoff)
    .limit(200);
  if (error) throw new Error(`Cleanup query failed: ${error.message}`);
  const rows = (data ?? []) as ScreenshotRow[];
  if (rows.length === 0) return 0;

  const paths = rows.map((r) => r.storage_path);
  const { error: storageError } = await db.storage
    .from(SCREENSHOT_BUCKET)
    .remove(paths);
  if (storageError) {
    log.warn(`cleanup: storage removal failed: ${storageError.message}`);
  }

  const { error: deleteError } = await db
    .from("pp_screenshots")
    .delete()
    .in("id", rows.map((r) => r.id));
  if (deleteError) {
    throw new Error(`Cleanup row deletion failed: ${deleteError.message}`);
  }

  log.info(`cleanup: removed ${rows.length} screenshot(s) older than ${settings.screenshotRetentionDays} days`);
  return rows.length;
}
