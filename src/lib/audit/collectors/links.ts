/**
 * Link checker. Samples internal links from the parsed document and verifies
 * they resolve, with bounded concurrency and per-request timeouts.
 */
import type { CheerioAPI } from "cheerio";
import type { LinkCheckResult } from "../types";

const MAX_LINKS = 20;
const CONCURRENCY = 5;
const REQUEST_TIMEOUT_MS = 8_000;

export interface LinkFacts {
  ok: boolean;
  checked: LinkCheckResult[];
  totalInternal: number;
}

export async function collectLinkFacts(
  $: CheerioAPI,
  baseUrl: string,
): Promise<LinkFacts> {
  const base = new URL(baseUrl);
  const navSelectors = new Set<string>();
  $("nav a[href], header a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (href) navSelectors.add(href);
  });

  const internal = new Map<string, boolean>(); // url -> inNav
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    if (/^(#|mailto:|tel:|javascript:|data:)/i.test(href)) return;
    try {
      const resolved = new URL(href, base);
      if (resolved.hostname !== base.hostname) return;
      resolved.hash = "";
      const key = resolved.toString();
      const inNav = navSelectors.has(href);
      internal.set(key, (internal.get(key) ?? false) || inNav);
    } catch {
      // unparseable href — skip
    }
  });

  // Deterministic sample: nav links first, then document order, capped.
  const entries = Array.from(internal.entries());
  entries.sort((a, b) => Number(b[1]) - Number(a[1]));
  const sample = entries.slice(0, MAX_LINKS);

  const results: LinkCheckResult[] = [];
  for (let i = 0; i < sample.length; i += CONCURRENCY) {
    const batch = sample.slice(i, i + CONCURRENCY);
    const settled = await Promise.all(
      batch.map(([url, inNav]) => checkLink(url, inNav)),
    );
    results.push(...settled);
  }

  return { ok: true, checked: results, totalInternal: internal.size };
}

async function checkLink(url: string, inNav: boolean): Promise<LinkCheckResult> {
  const headers = { "user-agent": "ProductPolish/1.0 (+website quality audit)" };
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    // Some servers reject HEAD; retry those with GET before judging.
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }
    return { url, status: res.status, ok: res.status < 400, inNav };
  } catch (err) {
    return {
      url,
      status: 0,
      ok: false,
      inNav,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
