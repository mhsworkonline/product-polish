/**
 * Supabase data access. All Product Polish tables live in the shared
 * "my-common" project and are prefixed pp_. This module is server-only.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditStatus,
  CategoryScore,
  ReportMetadata,
  ReportPayload,
  RuleResult,
  Verdict,
  VerdictLevel,
} from "@/lib/audit/types";

export interface AuditRow {
  id: string;
  url: string;
  final_url: string | null;
  page_title: string | null;
  status: AuditStatus;
  current_step: string | null;
  progress: number;
  error: string | null;
  overall_score: number | null;
  category_scores: CategoryScore[] | null;
  verdict: VerdictLevel | null;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface ReportRow {
  id: string;
  audit_id: string;
  results: RuleResult[];
  metadata: (ReportMetadata & { verdict: Verdict }) | null;
  created_at: string;
}

export interface ScreenshotRow {
  id: string;
  audit_id: string;
  device: "desktop" | "tablet" | "mobile";
  storage_path: string;
  public_url: string;
  width: number;
  height: number;
  created_at: string;
}

export const SCREENSHOT_BUCKET = "pp_screenshots";

let client: SupabaseClient | null = null;

export function getDb(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env.local");
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

// ---------------------------------------------------------------------------
// Audits
// ---------------------------------------------------------------------------

export async function createAudit(url: string): Promise<AuditRow> {
  const { data, error } = await getDb()
    .from("pp_audits")
    .insert({ url, status: "pending", current_step: "Queued", progress: 0 })
    .select()
    .single();
  if (error) throw new Error(`Failed to create audit: ${error.message}`);
  return data as AuditRow;
}

export async function updateAudit(
  id: string,
  patch: Partial<Omit<AuditRow, "id" | "created_at">>,
): Promise<void> {
  const { error } = await getDb().from("pp_audits").update(patch).eq("id", id);
  if (error) throw new Error(`Failed to update audit: ${error.message}`);
}

export async function getAudit(id: string): Promise<AuditRow | null> {
  const { data, error } = await getDb()
    .from("pp_audits")
    .select()
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load audit: ${error.message}`);
  return data as AuditRow | null;
}

export async function listAudits(limit = 50): Promise<AuditRow[]> {
  const { data, error } = await getDb()
    .from("pp_audits")
    .select()
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to list audits: ${error.message}`);
  return (data ?? []) as AuditRow[];
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export async function saveReport(
  auditId: string,
  payload: ReportPayload,
): Promise<void> {
  const { error } = await getDb().from("pp_reports").insert({
    audit_id: auditId,
    results: payload.results,
    metadata: { ...payload.metadata, verdict: payload.verdict },
  });
  if (error) throw new Error(`Failed to save report: ${error.message}`);
}

export async function getReport(auditId: string): Promise<ReportRow | null> {
  const { data, error } = await getDb()
    .from("pp_reports")
    .select()
    .eq("audit_id", auditId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Failed to load report: ${error.message}`);
  return data as ReportRow | null;
}

// ---------------------------------------------------------------------------
// Screenshots
// ---------------------------------------------------------------------------

export async function saveScreenshotRow(
  row: Omit<ScreenshotRow, "id" | "created_at">,
): Promise<void> {
  const { error } = await getDb().from("pp_screenshots").insert(row);
  if (error) throw new Error(`Failed to save screenshot: ${error.message}`);
}

export async function getScreenshots(auditId: string): Promise<ScreenshotRow[]> {
  const { data, error } = await getDb()
    .from("pp_screenshots")
    .select()
    .eq("audit_id", auditId)
    .order("device");
  if (error) throw new Error(`Failed to load screenshots: ${error.message}`);
  return (data ?? []) as ScreenshotRow[];
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export interface AppSettings {
  screenshotRetentionDays: number;
  defaultDeviceTab: "desktop" | "tablet" | "mobile";
}

export const DEFAULT_SETTINGS: AppSettings = {
  screenshotRetentionDays: 30,
  defaultDeviceTab: "desktop",
};

export async function getSettings(): Promise<AppSettings> {
  const { data, error } = await getDb()
    .from("pp_settings")
    .select()
    .eq("key", "app")
    .maybeSingle();
  if (error || !data) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(data.value as Partial<AppSettings>) };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const { error } = await getDb()
    .from("pp_settings")
    .upsert({ key: "app", value: settings, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Failed to save settings: ${error.message}`);
}
