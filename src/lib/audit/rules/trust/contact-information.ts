import { defineRule, failed, passed } from "../define";

const PHONE_PATTERN = /(\+?\d[\d\s().-]{7,}\d)/;

export const rule = defineRule({
  id: "trust-contact-info",
  title: "Contact Information",
  category: "trust",
  severity: "moderate",
  impact: "medium",
  effort: "low",
  description:
    "Visible contact details (email, phone or address) reassure visitors that a real organisation stands behind the site.",
  recommendation:
    "Add an email address, phone number or physical address to the footer or a contact page.",
  evaluate(ctx) {
    const $ = ctx.$;
    const found: string[] = [];
    if ($('a[href^="mailto:"]').length > 0) found.push("email link (mailto:)");
    if ($('a[href^="tel:"]').length > 0) found.push("phone link (tel:)");
    if ($("address").length > 0) found.push("<address> element");
    if (found.length === 0 && PHONE_PATTERN.test(ctx.page.bodyText)) {
      found.push("phone-number-like text");
    }
    if (
      found.length === 0 &&
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(ctx.page.bodyText)
    ) {
      found.push("email address in text");
    }
    if (found.length > 0) {
      return passed(`Contact information found: ${found.join(", ")}.`);
    }
    return failed("No email, phone number or address was found on the page.");
  },
});
