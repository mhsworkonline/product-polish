import type { Metadata } from "next";
import {
  Accessibility,
  FileText,
  Gauge,
  Link2,
  MonitorSmartphone,
  ShieldCheck,
} from "lucide-react";
import { AuditForm } from "@/components/audit-form";
import { RULES } from "@/lib/audit/rules";
import { CATEGORIES } from "@/lib/audit/types";

export const metadata: Metadata = { title: "New Audit" };

const FEATURES = [
  {
    icon: Gauge,
    title: "Performance",
    text: "Lighthouse scores, paint metrics, JavaScript weight and oversized images.",
  },
  {
    icon: Accessibility,
    title: "Accessibility",
    text: "axe-core scans for alt text, contrast, labels and keyboard navigation.",
  },
  {
    icon: MonitorSmartphone,
    title: "Responsive",
    text: "Real screenshots at desktop, tablet and mobile with overflow detection.",
  },
  {
    icon: Link2,
    title: "Navigation & UX",
    text: "Broken links, dead navigation, missing CTAs and JavaScript errors.",
  },
  {
    icon: ShieldCheck,
    title: "Trust",
    text: "HTTPS, privacy policy, terms and visible contact information.",
  },
  {
    icon: FileText,
    title: "Professional PDF",
    text: "Download a consulting-grade PDF report you can hand to any client.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-6">
      <section className="flex flex-col items-center pt-20 pb-14 text-center md:pt-28">
        <span className="mb-5 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground">
          {RULES.length} deterministic checks · {CATEGORIES.length} categories · no AI at runtime
        </span>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
          Is your website ready to launch?
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
          Product Polish audits any public website for performance,
          accessibility, UX and trust — then hands you a scored, prioritized
          report with screenshots and a professional PDF.
        </p>
        <div className="mt-8 flex w-full justify-center">
          <AuditForm size="lg" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Audits take about a minute. Enter any public URL — e.g. your staging site.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-border bg-card p-5"
          >
            <f.icon className="size-5 text-primary" aria-hidden />
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              {f.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {f.text}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
