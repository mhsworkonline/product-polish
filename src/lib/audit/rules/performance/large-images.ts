import { defineRule, failed, passed, formatBytes } from "../define";

const LARGE_IMAGE_BYTES = 300 * 1024;

export const rule = defineRule({
  id: "perf-large-images",
  title: "Large Images",
  category: "performance",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Individual images larger than 300 KB slow down page loads and waste bandwidth on mobile connections.",
  recommendation:
    "Convert large images to WebP/AVIF, resize them to their displayed dimensions and use responsive srcset attributes.",
  evaluate(ctx) {
    const images = ctx.requests.filter((r) => r.resourceType === "image");
    if (images.length === 0) return passed("No images were loaded by this page.");
    const large = images
      .filter((r) => r.bytes > LARGE_IMAGE_BYTES)
      .sort((a, b) => b.bytes - a.bytes);
    if (large.length === 0) {
      return passed(
        `All ${images.length} image(s) are under ${formatBytes(LARGE_IMAGE_BYTES)}.`,
      );
    }
    return failed(
      `${large.length} of ${images.length} image(s) exceed ${formatBytes(LARGE_IMAGE_BYTES)}.`,
      large.slice(0, 8).map((r) => `${formatBytes(r.bytes)} — ${r.url}`),
    );
  },
});
