"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateSettingsAction, type SettingsFormState } from "./actions";
import type { AppSettings } from "@/lib/db";

const INITIAL: SettingsFormState = { ok: true, message: "" };

export function SettingsForm({ settings }: { settings: AppSettings }) {
  const [state, action, pending] = useActionState(updateSettingsAction, INITIAL);

  return (
    <form action={action} className="space-y-6">
      <div>
        <label
          htmlFor="retentionDays"
          className="text-sm font-medium text-foreground"
        >
          Screenshot retention (days)
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Screenshots older than this are deleted automatically. Default: 30.
        </p>
        <Input
          id="retentionDays"
          name="retentionDays"
          type="number"
          min={1}
          max={365}
          defaultValue={settings.screenshotRetentionDays}
          required
          className="mt-2 max-w-40"
        />
      </div>

      <div>
        <label
          htmlFor="defaultDeviceTab"
          className="text-sm font-medium text-foreground"
        >
          Default screenshot device
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Which device tab opens first in reports.
        </p>
        <select
          id="defaultDeviceTab"
          name="defaultDeviceTab"
          defaultValue={settings.defaultDeviceTab}
          className="mt-2 flex h-9 w-full max-w-40 rounded-md border border-input bg-card px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="desktop">Desktop</option>
          <option value="tablet">Tablet</option>
          <option value="mobile">Mobile</option>
        </select>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
        {state.message && (
          <p
            role="status"
            className={`text-sm ${state.ok ? "text-emerald-700" : "text-destructive"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
