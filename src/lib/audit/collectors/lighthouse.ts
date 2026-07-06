/**
 * Lighthouse collector. Launches a dedicated headless Chromium (Playwright's
 * bundled binary) with a remote-debugging port and runs Lighthouse's
 * performance category against it. Lighthouse is ESM-only, so it is imported
 * dynamically at call time.
 */
import { chromium } from "playwright";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { LighthouseFacts } from "../types";
import { log } from "../logger";

const LIGHTHOUSE_TIMEOUT_MS = 55_000;

function failed(error: string): LighthouseFacts {
  return {
    ok: false,
    error,
    performanceScore: null,
    fcpMs: null,
    lcpMs: null,
    speedIndexMs: null,
    tbtMs: null,
    cls: null,
  };
}

export async function collectLighthouseFacts(
  url: string,
): Promise<LighthouseFacts> {
  const port = 9222 + Math.floor(Math.random() * 20_000);
  const userDataDir = mkdtempSync(join(tmpdir(), "pp-lh-"));
  let chrome: ChildProcess | null = null;

  try {
    const executable = chromium.executablePath();
    chrome = spawn(
      executable,
      [
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        "--headless=new",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "about:blank",
      ],
      { stdio: "ignore" },
    );

    await waitForDebugger(port, 20_000);

    const { default: lighthouse } = await import("lighthouse");
    const run = lighthouse(url, {
      port,
      output: "json",
      logLevel: "silent",
      onlyCategories: ["performance"],
      formFactor: "desktop",
      screenEmulation: {
        mobile: false,
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        disabled: false,
      },
    });
    const result = await withTimeout(run, LIGHTHOUSE_TIMEOUT_MS);
    const lhr = result?.lhr;
    if (!lhr) return failed("Lighthouse returned no result.");

    const audit = (id: string): number | null => {
      const value = lhr.audits[id]?.numericValue;
      return typeof value === "number" ? Math.round(value) : null;
    };
    const perf = lhr.categories.performance?.score;

    return {
      ok: true,
      performanceScore: typeof perf === "number" ? Math.round(perf * 100) : null,
      fcpMs: audit("first-contentful-paint"),
      lcpMs: audit("largest-contentful-paint"),
      speedIndexMs: audit("speed-index"),
      tbtMs: audit("total-blocking-time"),
      cls: lhr.audits["cumulative-layout-shift"]?.numericValue ?? null,
    };
  } catch (err) {
    log.error("lighthouse failed", err);
    return failed(err instanceof Error ? err.message : String(err));
  } finally {
    chrome?.kill();
    // Give Chrome a moment to release the profile dir before deleting it.
    setTimeout(() => {
      try {
        rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        /* best effort */
      }
    }, 2_000).unref();
  }
}

async function waitForDebugger(port: number, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`, {
        signal: AbortSignal.timeout(1_000),
      });
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Chromium debugging port never became ready.");
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Lighthouse timed out after ${ms / 1000}s.`)),
          ms,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
