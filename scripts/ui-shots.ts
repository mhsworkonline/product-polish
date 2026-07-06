/** Captures screenshots of the app's own pages for visual review. */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3000";
const AUDIT_ID = process.argv[2];

async function main() {
  mkdirSync("scripts/out", { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  const targets: Array<[string, string]> = [
    ["landing", `${BASE}/`],
    ["dashboard", `${BASE}/dashboard`],
    ["settings", `${BASE}/settings`],
  ];
  if (AUDIT_ID) targets.push(["report", `${BASE}/audits/${AUDIT_ID}`]);

  for (const [name, url] of targets) {
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({
      path: `scripts/out/ui-${name}.png`,
      fullPage: name === "report",
    });
    console.log(`captured ${name}`);
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
