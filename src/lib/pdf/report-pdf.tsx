/**
 * Professional PDF report rendered with @react-pdf/renderer. Pure layout —
 * charts are drawn with plain Views (bars) so no chart library is needed.
 */
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { AuditRow, ReportRow, ScreenshotRow } from "@/lib/db";
import type { CategoryScore, RuleResult, Verdict } from "@/lib/audit/types";
import { CATEGORY_LABELS } from "@/lib/audit/types";

const COLORS = {
  ink: "#0f172a",
  slate: "#475569",
  faint: "#94a3b8",
  line: "#e2e8f0",
  bg: "#f8fafc",
  teal: "#0d9488",
  tealDark: "#115e59",
  good: "#059669",
  warn: "#d97706",
  bad: "#dc2626",
  white: "#ffffff",
  sidebar: "#0f172a",
};

function scoreColor(score: number): string {
  if (score >= 85) return COLORS.good;
  if (score >= 60) return COLORS.warn;
  return COLORS.bad;
}

/** Helvetica (WinAnsi) lacks ≤/≥/✓ — swap them for renderable equivalents. */
function pdfSafe(text: string): string {
  return text.replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/✓/g, "-");
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: COLORS.ink,
    paddingTop: 44,
    paddingBottom: 56,
    paddingHorizontal: 44,
  },
  headerBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: COLORS.teal,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  brand: { fontSize: 12, fontFamily: "Helvetica-Bold", color: COLORS.ink },
  brandSub: { fontSize: 8, color: COLORS.faint, marginTop: 2 },
  h1: { fontSize: 22, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  h2: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    marginTop: 18,
  },
  meta: { fontSize: 9, color: COLORS.slate },
  card: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 6,
    padding: 12,
    backgroundColor: COLORS.white,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: COLORS.faint,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 8,
  },
});

function Footer({ url }: { url: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>Product Polish — Website Quality Audit</Text>
      <Text>{url}</Text>
      <Text
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

function Brand() {
  return (
    <View style={styles.brandRow}>
      <View>
        <Text style={styles.brand}>PRODUCT POLISH</Text>
        <Text style={styles.brandSub}>Automated Website Quality Audit</Text>
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 5,
          backgroundColor: COLORS.teal,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: COLORS.white, fontSize: 11, fontFamily: "Helvetica-Bold" }}>
          P
        </Text>
      </View>
    </View>
  );
}

function ScoreBlock({ score, verdict }: { score: number; verdict?: Verdict }) {
  const color = scoreColor(score);
  return (
    <View style={[styles.card, { flexDirection: "row", alignItems: "center", gap: 16 }]}>
      <View
        style={{
          width: 84,
          height: 84,
          borderRadius: 42,
          borderWidth: 5,
          borderColor: color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 26, fontFamily: "Helvetica-Bold", color }}>
          {score}
        </Text>
        <Text style={{ fontSize: 7, color: COLORS.faint }}>/ 100</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontFamily: "Helvetica-Bold", color }}>
          {verdict?.label ?? "Overall Score"}
        </Text>
        <Text style={{ fontSize: 9, color: COLORS.slate, marginTop: 4, lineHeight: 1.5 }}>
          {verdict?.summary ?? ""}
        </Text>
      </View>
    </View>
  );
}

function CategoryBars({ scores }: { scores: CategoryScore[] }) {
  const scored = scores.filter((s) => s.score !== null);
  return (
    <View style={styles.card}>
      {scored.map((s, i) => {
        const value = s.score as number;
        return (
          <View
            key={s.category}
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: i === scored.length - 1 ? 0 : 7,
            }}
          >
            <Text style={{ width: 110, fontSize: 8.5, color: COLORS.slate }}>
              {s.label}
            </Text>
            <View
              style={{
                flex: 1,
                height: 7,
                backgroundColor: COLORS.bg,
                borderRadius: 3.5,
                marginHorizontal: 8,
              }}
            >
              <View
                style={{
                  width: `${value}%`,
                  height: 7,
                  backgroundColor: scoreColor(value),
                  borderRadius: 3.5,
                }}
              />
            </View>
            <Text
              style={{
                width: 24,
                fontSize: 8.5,
                fontFamily: "Helvetica-Bold",
                textAlign: "right",
                color: scoreColor(value),
              }}
            >
              {value}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function SummaryRow({
  critical,
  warnings,
  passed,
  notSupported,
}: {
  critical: number;
  warnings: number;
  passed: number;
  notSupported: number;
}) {
  const items = [
    { label: "Critical issues", value: critical, color: COLORS.bad },
    { label: "Warnings", value: warnings, color: COLORS.warn },
    { label: "Checks passed", value: passed, color: COLORS.good },
    { label: "Not yet supported", value: notSupported, color: COLORS.faint },
  ];
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {items.map((item) => (
        <View key={item.label} style={[styles.card, { flex: 1, padding: 10 }]}>
          <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", color: item.color }}>
            {item.value}
          </Text>
          <Text style={{ fontSize: 7.5, color: COLORS.slate, marginTop: 2 }}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function FindingBlock({ result, rank }: { result: RuleResult; rank?: number }) {
  const sevColor =
    result.severity === "critical"
      ? COLORS.bad
      : result.severity === "serious"
        ? "#ea580c"
        : result.severity === "moderate"
          ? COLORS.warn
          : COLORS.faint;
  return (
    <View style={[styles.card, { marginBottom: 8 }]} wrap={false}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
        {rank !== undefined && (
          <Text
            style={{
              fontSize: 8,
              fontFamily: "Helvetica-Bold",
              color: COLORS.slate,
              marginRight: 6,
            }}
          >
            #{rank}
          </Text>
        )}
        <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", flex: 1 }}>
          {result.title}
        </Text>
        <Text
          style={{
            fontSize: 7,
            fontFamily: "Helvetica-Bold",
            color: COLORS.white,
            backgroundColor: sevColor,
            paddingHorizontal: 5,
            paddingVertical: 2,
            borderRadius: 3,
            textTransform: "uppercase",
          }}
        >
          {result.severity}
        </Text>
      </View>
      <Text style={{ fontSize: 7.5, color: COLORS.faint, marginBottom: 3 }}>
        {CATEGORY_LABELS[result.category]} · Impact: {result.impact} · Effort: {result.effort}
      </Text>
      <Text style={{ fontSize: 8.5, color: COLORS.slate, lineHeight: 1.5 }}>
        {pdfSafe(result.details)}
      </Text>
      <View
        style={{
          marginTop: 6,
          backgroundColor: COLORS.bg,
          borderRadius: 4,
          padding: 8,
        }}
      >
        <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: COLORS.tealDark }}>
          RECOMMENDATION
        </Text>
        <Text style={{ fontSize: 8.5, color: COLORS.slate, marginTop: 2, lineHeight: 1.5 }}>
          {result.recommendation}
        </Text>
      </View>
    </View>
  );
}

export interface PdfData {
  audit: AuditRow;
  report: ReportRow;
  screenshots: ScreenshotRow[];
}

export function ReportPdf({ audit, report, screenshots }: PdfData) {
  const results = report.results;
  const verdict = report.metadata?.verdict;
  const severityOrder = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const;
  const issues = results
    .filter((r) => r.status === "failed" || r.status === "partial")
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  const critical = issues.filter((r) => r.severity === "critical");
  const warnings = issues.filter((r) => r.severity !== "critical");
  const passed = results.filter((r) => r.status === "passed");
  const notSupported = results.filter((r) => r.status === "not_supported");
  const checklist = results.filter(
    (r) =>
      (r.severity === "critical" || r.severity === "serious") &&
      r.status !== "skipped" &&
      r.status !== "not_supported",
  );
  const hostname = (() => {
    try {
      return new URL(audit.url).hostname;
    } catch {
      return audit.url;
    }
  })();
  const auditedAt = new Date(audit.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Document
      title={`Product Polish Audit — ${hostname}`}
      author="Product Polish"
      subject="Website Quality Audit Report"
    >
      {/* Page 1 — Executive summary */}
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBand} fixed />
        <Brand />
        <Text style={styles.h1}>{hostname}</Text>
        <Text style={styles.meta}>
          {audit.final_url ?? audit.url} · Audited {auditedAt}
          {audit.duration_ms !== null &&
            ` · Completed in ${Math.round(audit.duration_ms / 1000)}s`}
        </Text>

        <View style={{ marginTop: 18 }}>
          <ScoreBlock score={audit.overall_score ?? 0} verdict={verdict} />
        </View>

        <Text style={styles.h2}>Summary</Text>
        <SummaryRow
          critical={critical.length}
          warnings={warnings.length}
          passed={passed.length}
          notSupported={notSupported.length}
        />

        <Text style={styles.h2}>Category scores</Text>
        <CategoryBars scores={audit.category_scores ?? []} />

        <Text style={styles.h2}>Launch checklist</Text>
        <View style={styles.card}>
          {checklist.map((item, i) => (
            <View
              key={item.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: i === checklist.length - 1 ? 0 : 5,
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  marginRight: 6,
                  backgroundColor:
                    item.status === "passed"
                      ? COLORS.good
                      : item.status === "error"
                        ? COLORS.faint
                        : COLORS.bad,
                }}
              />
              <Text style={{ fontSize: 8.5, flex: 1 }}>{item.title}</Text>
              <Text style={{ fontSize: 7.5, color: COLORS.faint }}>
                {item.status === "passed"
                  ? "Done"
                  : item.status === "error"
                    ? "Could not verify"
                    : "Fix before launch"}
              </Text>
            </View>
          ))}
        </View>
        <Footer url={audit.url} />
      </Page>

      {/* Page 2 — Screenshots */}
      {screenshots.length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.headerBand} fixed />
          <Brand />
          <Text style={styles.h2}>Responsive screenshots</Text>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
            {(["desktop", "tablet", "mobile"] as const).map((device) => {
              const shot = screenshots.find((s) => s.device === device);
              if (!shot) return null;
              const widths = { desktop: 250, tablet: 130, mobile: 90 };
              return (
                <View key={device} style={{ width: widths[device] }}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image, not a DOM <img> */}
                  <Image
                    src={shot.public_url}
                    style={{
                      width: widths[device],
                      borderRadius: 4,
                      borderWidth: 1,
                      borderColor: COLORS.line,
                    }}
                  />
                  <Text
                    style={{
                      fontSize: 7.5,
                      color: COLORS.faint,
                      marginTop: 4,
                      textAlign: "center",
                    }}
                  >
                    {device.charAt(0).toUpperCase() + device.slice(1)} · {shot.width} × {shot.height}
                  </Text>
                </View>
              );
            })}
          </View>
          <Footer url={audit.url} />
        </Page>
      )}

      {/* Findings pages */}
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBand} fixed />
        <Brand />
        {issues.length > 0 ? (
          <>
            <Text style={styles.h2}>
              Priority findings ({issues.length}) — ordered by severity and impact
            </Text>
            {issues.map((r, i) => (
              <FindingBlock key={r.id} result={r} rank={i + 1} />
            ))}
          </>
        ) : (
          <Text style={styles.h2}>No issues found — excellent work.</Text>
        )}

        <Text style={styles.h2}>Passed checks ({passed.length})</Text>
        <View style={styles.card}>
          {passed.map((r, i) => (
            <View
              key={r.id}
              style={{
                flexDirection: "row",
                marginBottom: i === passed.length - 1 ? 0 : 4,
              }}
              wrap={false}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: COLORS.good,
                  marginRight: 6,
                  marginTop: 2,
                }}
              />
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", width: 150 }}>
                {r.title}
              </Text>
              <Text style={{ fontSize: 8, color: COLORS.slate, flex: 1 }}>
                {pdfSafe(r.details)}
              </Text>
            </View>
          ))}
        </View>

        {notSupported.length > 0 && (
          <>
            <Text style={styles.h2}>Not yet supported ({notSupported.length})</Text>
            <View style={styles.card}>
              {notSupported.map((r, i) => (
                <Text
                  key={r.id}
                  style={{
                    fontSize: 8.5,
                    color: COLORS.slate,
                    marginBottom: i === notSupported.length - 1 ? 0 : 4,
                  }}
                >
                  {r.title} — cannot be verified reliably by automated tooling.
                </Text>
              ))}
            </View>
          </>
        )}
        <Footer url={audit.url} />
      </Page>
    </Document>
  );
}
