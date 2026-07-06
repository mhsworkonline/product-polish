/** Minimal structured logger for the audit engine. */

function format(level: string, message: string, err?: unknown): string {
  const base = `[product-polish] ${new Date().toISOString()} ${level} ${message}`;
  if (err === undefined) return base;
  const detail = err instanceof Error ? `${err.message}` : String(err);
  return `${base} — ${detail}`;
}

export const log = {
  info(message: string): void {
    console.log(format("INFO", message));
  },
  warn(message: string, err?: unknown): void {
    console.warn(format("WARN", message, err));
  },
  error(message: string, err?: unknown): void {
    console.error(format("ERROR", message, err));
  },
};
