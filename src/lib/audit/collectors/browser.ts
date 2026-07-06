/**
 * Playwright collector: loads the target page once in headless Chromium and
 * gathers everything that requires a real browser — network activity, console
 * errors, screenshots at three viewports, axe-core results, keyboard
 * navigation behaviour and computed-style facts.
 */
import { chromium, type Browser, type Page } from "playwright";
import axeCore from "axe-core";
import type {
  AxeFacts,
  BrowserFacts,
  NetworkRequest,
  PageFacts,
  ViewportResult,
} from "../types";
import { log } from "../logger";

const NAV_TIMEOUT_MS = 30_000;
const SETTLE_MS = 2_500;

export const VIEWPORTS = [
  { device: "desktop" as const, width: 1440, height: 900 },
  { device: "tablet" as const, width: 768, height: 1024 },
  { device: "mobile" as const, width: 375, height: 812 },
];

function emptyPageFacts(): PageFacts {
  return {
    fontFamilies: [],
    buttonRadii: [],
    keyboardStops: 0,
    keyboardTrap: false,
    hasFooter: false,
    bodyText: "",
  };
}

export async function collectBrowserFacts(
  url: string,
  onStep: (step: string) => void,
): Promise<BrowserFacts> {
  const facts: BrowserFacts = {
    ok: false,
    finalUrl: url,
    pageTitle: "",
    html: "",
    consoleErrors: [],
    requests: [],
    viewports: [],
    page: emptyPageFacts(),
    axe: { ok: false, violations: [], passCount: 0 },
  };

  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      // Strict CSPs (e.g. stripe.com) would otherwise block the axe-core
      // injection; bypassing CSP only affects our injected script.
      bypassCSP: true,
      viewport: { width: VIEWPORTS[0].width, height: VIEWPORTS[0].height },
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 ProductPolish/1.0",
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error" && facts.consoleErrors.length < 50) {
        facts.consoleErrors.push(msg.text().slice(0, 500));
      }
    });
    page.on("pageerror", (err) => {
      if (facts.consoleErrors.length < 50) {
        facts.consoleErrors.push(String(err).slice(0, 500));
      }
    });
    page.on("response", (response) => {
      void (async () => {
        try {
          const req = response.request();
          const entry: NetworkRequest = {
            url: response.url().slice(0, 500),
            resourceType: req.resourceType(),
            status: response.status(),
            bytes: 0,
          };
          try {
            const sizes = await req.sizes();
            entry.bytes = Math.max(sizes.responseBodySize, 0);
          } catch {
            // sizes() unavailable for some responses; keep 0
          }
          if (facts.requests.length < 500) facts.requests.push(entry);
        } catch {
          // response detached during navigation — ignore
        }
      })();
    });

    onStep("Loading page");
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAV_TIMEOUT_MS,
    });
    if (!response) throw new Error("The page did not return a response.");
    if (response.status() >= 400) {
      throw new Error(`The site responded with HTTP ${response.status()}.`);
    }
    await page
      .waitForLoadState("networkidle", { timeout: 10_000 })
      .catch(() => undefined);
    await page.waitForTimeout(SETTLE_MS);

    facts.finalUrl = page.url();
    facts.pageTitle = (await page.title()).slice(0, 300);
    facts.html = await page.content();

    onStep("Analyzing rendered page");
    facts.page = await collectPageFacts(page);

    onStep("Testing keyboard navigation");
    const kb = await testKeyboardNavigation(page);
    facts.page.keyboardStops = kb.stops;
    facts.page.keyboardTrap = kb.trap;

    onStep("Running accessibility scan (axe-core)");
    facts.axe = await runAxe(page);

    onStep("Capturing screenshots");
    for (const vp of VIEWPORTS) {
      const result: ViewportResult = {
        device: vp.device,
        width: vp.width,
        height: vp.height,
        captured: false,
        horizontalOverflow: false,
      };
      try {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(600);
        result.horizontalOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth + 5,
        );
        result.screenshot = await page.screenshot({
          type: "jpeg",
          quality: 80,
          timeout: 15_000,
        });
        result.captured = true;
      } catch (err) {
        log.warn(`screenshot ${vp.device} failed`, err);
      }
      facts.viewports.push(result);
    }

    facts.ok = true;
  } catch (err) {
    facts.error = friendlyLoadError(err instanceof Error ? err.message : String(err));
    log.error("browser collector failed", err);
  } finally {
    await browser?.close().catch(() => undefined);
  }
  return facts;
}

/** Maps raw browser/network errors to messages a user can act on. */
function friendlyLoadError(message: string): string {
  if (message.includes("ERR_NAME_NOT_RESOLVED")) {
    return "The domain could not be found. Check the URL for typos — the site may not exist.";
  }
  if (message.includes("ERR_CONNECTION_REFUSED") || message.includes("ERR_CONNECTION_FAILED")) {
    return "The website refused the connection. It may be offline or blocking automated tools.";
  }
  if (message.includes("ERR_CONNECTION_TIMED_OUT") || message.includes("Timeout") || message.includes("timeout")) {
    return "The website took too long to respond and the audit timed out.";
  }
  if (message.includes("ERR_CERT") || message.includes("ERR_SSL")) {
    return "The website's SSL certificate is invalid, so a secure connection could not be established.";
  }
  if (message.includes("ERR_TOO_MANY_REDIRECTS")) {
    return "The website redirected too many times and never settled on a page.";
  }
  if (/HTTP (401|403)/.test(message)) {
    return "The website blocked the audit (access denied). It may require login or block robots.";
  }
  return message;
}

/** Computed-style and structural facts gathered inside the page. */
async function collectPageFacts(page: Page): Promise<PageFacts> {
  const raw = await page.evaluate(() => {
    const fonts = new Set<string>();
    const radii = new Set<string>();
    const all = Array.from(document.querySelectorAll("body *")).slice(0, 3000);
    for (const el of all) {
      const style = getComputedStyle(el);
      if (el.textContent && el.textContent.trim().length > 0) {
        const fam = style.fontFamily.split(",")[0]?.trim().replace(/["']/g, "");
        if (fam) fonts.add(fam.toLowerCase());
      }
    }
    const buttons = Array.from(
      document.querySelectorAll(
        'button, [role="button"], input[type="submit"], a[class*="btn" i], a[class*="button" i]',
      ),
    ).slice(0, 200);
    for (const el of buttons) {
      // Pill buttons use huge radii (9999px computes to ~3.4e7px); collapse
      // anything oversized to "pill" so they compare as one style.
      const normalized = getComputedStyle(el)
        .borderRadius.split(" ")
        .map((part) => (parseFloat(part) > 500 ? "pill" : part))
        .join(" ");
      radii.add(normalized);
    }
    return {
      fontFamilies: Array.from(fonts).slice(0, 20),
      buttonRadii: Array.from(radii).slice(0, 20),
      hasFooter: !!document.querySelector('footer, [class*="footer" i]'),
      bodyText: (document.body?.innerText ?? "").slice(0, 60_000),
    };
  });
  return { ...raw, keyboardStops: 0, keyboardTrap: false };
}

/**
 * Presses Tab repeatedly and counts distinct focus stops. A page where focus
 * never moves (or cycles between two elements immediately) fails keyboard
 * navigation.
 */
async function testKeyboardNavigation(
  page: Page,
): Promise<{ stops: number; trap: boolean }> {
  try {
    await page.evaluate(() => (document.body as HTMLElement | null)?.focus());
    const seen: string[] = [];
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(80);
      const id = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return "";
        const tag = el.tagName.toLowerCase();
        const label =
          (el as HTMLElement).innerText?.slice(0, 30) ??
          el.getAttribute("aria-label") ??
          "";
        return `${tag}:${label}:${el.className}`.slice(0, 120);
      });
      if (id) seen.push(id);
    }
    const distinct = new Set(seen).size;
    // A trap: many presses but focus stuck on one element the whole time.
    const trap = seen.length >= 8 && distinct === 1;
    return { stops: distinct, trap };
  } catch {
    return { stops: 0, trap: false };
  }
}

async function runAxe(page: Page): Promise<AxeFacts> {
  try {
    await page.addScriptTag({ content: axeCore.source });
    const results = await page.evaluate(async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const axe = (window as any).axe;
      const r = await axe.run(document, {
        resultTypes: ["violations", "passes"],
      });
      return {
        violations: r.violations.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (v: any) => ({
            id: v.id as string,
            impact: (v.impact ?? null) as string | null,
            description: v.description as string,
            help: v.help as string,
            nodes: v.nodes.length as number,
            sampleTargets: v.nodes
              .slice(0, 3)
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .map((n: any) => String(n.target?.[0] ?? "").slice(0, 200)),
          }),
        ),
        passCount: r.passes.length as number,
      };
    });
    return { ok: true, ...results };
  } catch (err) {
    log.error("axe-core failed", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      violations: [],
      passCount: 0,
    };
  }
}
