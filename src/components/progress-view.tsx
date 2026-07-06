"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";
import { hostnameOf } from "@/lib/score";

interface PollResponse {
  status: "pending" | "running" | "completed" | "failed";
  currentStep: string | null;
  progress: number;
  error: string | null;
}

const STEPS = [
  "Loading page",
  "Analyzing rendered page",
  "Testing keyboard navigation",
  "Running accessibility scan",
  "Capturing screenshots",
  "Checking links",
  "Running Lighthouse",
  "Executing audit rules",
  "Calculating scores",
  "Saving report",
];

export function ProgressView({ auditId, url }: { auditId: string; url: string }) {
  const router = useRouter();
  const [state, setState] = useState<PollResponse>({
    status: "pending",
    currentStep: "Queued",
    progress: 0,
    error: null,
  });
  const stopped = useRef(false);

  useEffect(() => {
    stopped.current = false;
    const interval = setInterval(async () => {
      if (stopped.current) return;
      try {
        const res = await fetch(`/api/audits/${auditId}`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as PollResponse;
        setState(body);
        if (body.status === "completed" || body.status === "failed") {
          stopped.current = true;
          clearInterval(interval);
          router.refresh();
        }
      } catch {
        // transient network failure — keep polling
      }
    }, 1_200);
    return () => {
      stopped.current = true;
      clearInterval(interval);
    };
  }, [auditId, router]);

  const currentStep = state.currentStep ?? "Starting audit";
  const stepIndex = STEPS.findIndex((s) => currentStep.startsWith(s));

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 pt-24 text-center">
      <span className="relative flex size-14 items-center justify-center rounded-2xl bg-accent">
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      </span>
      <h1 className="mt-6 text-xl font-semibold tracking-tight">
        Auditing {hostnameOf(url)}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        {currentStep}…
      </p>

      <div className="mt-8 w-full">
        <Progress value={state.progress} aria-label="Audit progress" />
        <div className="mt-2 text-right text-xs tabular-nums text-muted-foreground">
          {state.progress}%
        </div>
      </div>

      <ol className="mt-6 w-full space-y-1.5 text-left">
        {STEPS.map((step, i) => {
          const done = stepIndex > i || state.status === "completed";
          const active = stepIndex === i;
          return (
            <li
              key={step}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm ${
                active
                  ? "bg-accent font-medium text-accent-foreground"
                  : done
                    ? "text-foreground/70"
                    : "text-muted-foreground/50"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  done ? "bg-primary" : active ? "animate-pulse bg-primary" : "bg-border"
                }`}
                aria-hidden
              />
              {step}
            </li>
          );
        })}
      </ol>

      <p className="mt-8 text-xs text-muted-foreground">
        Audits finish within 90 seconds. You can leave this page — the result
        will be on your dashboard.
      </p>
    </div>
  );
}
