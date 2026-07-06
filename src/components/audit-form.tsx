"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowRight } from "lucide-react";

export function AuditForm({ size = "lg" }: { size?: "lg" | "sm" }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !body.id) {
        setError(body.error ?? "The audit could not be started.");
        setSubmitting(false);
        return;
      }
      router.push(`/audits/${body.id}`);
    } catch {
      setError("Something went wrong starting the audit. Please try again.");
      setSubmitting(false);
    }
  }

  const isLarge = size === "lg";
  return (
    <form onSubmit={onSubmit} className="w-full max-w-xl">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="text"
          inputMode="url"
          placeholder="example.com"
          aria-label="Website URL to audit"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={submitting}
          required
          className={isLarge ? "h-12 flex-1 bg-card text-base" : "flex-1 bg-card"}
        />
        <Button
          type="submit"
          disabled={submitting}
          size={isLarge ? "lg" : "default"}
          className={isLarge ? "h-12 px-6" : ""}
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Starting…
            </>
          ) : (
            <>
              Start Audit
              <ArrowRight className="size-4" aria-hidden />
            </>
          )}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
