/** URL validation and normalization for audit targets. */

export interface ValidationResult {
  ok: boolean;
  url?: string;
  error?: string;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^\[?::1\]?$/,
  /\.local$/i,
  /^\[?f[cd][0-9a-f]{2}:/i,
];

/**
 * Validates a user-supplied URL and normalizes it to an absolute http(s) URL.
 * Rejects private/loopback hosts — this tool audits public websites only.
 */
export function validateUrl(input: string): ValidationResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Please enter a website URL." };
  if (raw.length > 2048) return { ok: false, error: "URL is too long." };

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw)
    ? raw
    : `https://${raw}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, error: "That doesn't look like a valid URL." };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// URLs are supported." };
  }

  const host = url.hostname;
  if (!host.includes(".") && host !== "localhost") {
    return { ok: false, error: "Please enter a full domain, e.g. example.com." };
  }
  if (PRIVATE_HOST_PATTERNS.some((p) => p.test(host))) {
    return { ok: false, error: "Private and local addresses cannot be audited." };
  }

  url.hash = "";
  return { ok: true, url: url.toString() };
}
