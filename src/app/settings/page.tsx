import type { Metadata } from "next";
import { getSettings } from "@/lib/db";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Minimal knobs — everything else just works.
      </p>
      <div className="mt-8 rounded-xl border border-border bg-card p-6">
        <SettingsForm settings={settings} />
      </div>
    </div>
  );
}
