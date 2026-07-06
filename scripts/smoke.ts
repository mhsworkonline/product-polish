/**
 * Standalone smoke test for the audit engine (no Next.js, no database).
 * Usage: npx tsx scripts/smoke.ts https://example.com
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { runAuditEngine } from "../src/lib/audit/engine";
import { validateUrl } from "../src/lib/audit/validate";

async function main() {
  const input = process.argv[2] ?? "https://example.com";
  const validated = validateUrl(input);
  if (!validated.ok || !validated.url) {
    console.error(`Invalid URL: ${validated.error}`);
    process.exit(1);
  }

  console.log(`Auditing ${validated.url} ...`);
  const started = Date.now();
  const result = await runAuditEngine(validated.url, (p) => {
    console.log(`  [${String(p.progress).padStart(3)}%] ${p.step}`);
  });
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s`);

  if (!result.ok || !result.payload) {
    console.error(`AUDIT FAILED: ${result.error}`);
    process.exit(1);
  }

  const { payload, screenshots } = result;
  console.log(`\nOverall score: ${payload.overallScore}/100 — ${payload.verdict.label}`);
  console.log("\nCategory scores:");
  for (const c of payload.categoryScores) {
    console.log(`  ${c.label.padEnd(18)} ${c.score === null ? "n/a" : c.score}`);
  }
  console.log("\nRule results:");
  for (const r of payload.results) {
    console.log(`  [${r.status.padEnd(13)}] ${r.id.padEnd(28)} ${r.details.slice(0, 90)}`);
  }
  if (payload.metadata.degraded.length > 0) {
    console.log(`\nDegraded: ${payload.metadata.degraded.join(" | ")}`);
  }

  mkdirSync("scripts/out", { recursive: true });
  for (const s of screenshots ?? []) {
    if (s.screenshot) {
      writeFileSync(`scripts/out/${s.device}.jpg`, s.screenshot);
      console.log(`Saved scripts/out/${s.device}.jpg (${s.screenshot.length} bytes)`);
    }
  }
  writeFileSync(
    "scripts/out/payload.json",
    JSON.stringify(payload, null, 2),
  );
  console.log("Saved scripts/out/payload.json");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
