import { defineRule, failed, partial, passed } from "../define";

export const rule = defineRule({
  id: "trust-https",
  title: "HTTPS",
  category: "trust",
  severity: "critical",
  impact: "high",
  effort: "low",
  description:
    "The site must be served over HTTPS with no insecure (http://) subresources, or browsers will flag it as not secure.",
  recommendation:
    "Install a TLS certificate (free via Let's Encrypt), redirect all HTTP traffic to HTTPS and fix mixed-content resources.",
  evaluate(ctx) {
    if (!ctx.isHttps) {
      return failed("The page is served over plain HTTP.");
    }
    const mixed = ctx.requests.filter(
      (r) => r.url.startsWith("http://") && !r.url.startsWith("http://localhost"),
    );
    if (mixed.length > 0) {
      return partial(
        50,
        `Served over HTTPS, but ${mixed.length} subresource(s) load over insecure HTTP (mixed content).`,
        mixed.slice(0, 5).map((r) => r.url),
      );
    }
    return passed("Served over HTTPS with no mixed content.");
  },
});
