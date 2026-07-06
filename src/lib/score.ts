/** Shared score → color/label helpers (client-safe, no server imports). */
import type { VerdictLevel } from "@/lib/audit/types";

export function scoreColor(score: number): string {
  if (score >= 85) return "var(--score-good)";
  if (score >= 60) return "var(--score-warn)";
  return "var(--score-bad)";
}

export function scoreGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 55) return "D";
  return "F";
}

export const VERDICT_STYLES: Record<
  VerdictLevel,
  { label: string; className: string }
> = {
  ready: {
    label: "Ready to Launch",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  "nearly-ready": {
    label: "Nearly Ready",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
  "needs-work": {
    label: "Needs Work",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  "not-ready": {
    label: "Not Ready",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
