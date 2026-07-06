"use server";

import { revalidatePath } from "next/cache";
import { getSettings, saveSettings } from "@/lib/db";

export interface SettingsFormState {
  ok: boolean;
  message: string;
}

export async function updateSettingsAction(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const retention = Number(formData.get("retentionDays"));
  const defaultTab = String(formData.get("defaultDeviceTab") ?? "desktop");

  if (!Number.isInteger(retention) || retention < 1 || retention > 365) {
    return { ok: false, message: "Retention must be between 1 and 365 days." };
  }
  if (!["desktop", "tablet", "mobile"].includes(defaultTab)) {
    return { ok: false, message: "Invalid default device." };
  }

  try {
    const current = await getSettings();
    await saveSettings({
      ...current,
      screenshotRetentionDays: retention,
      defaultDeviceTab: defaultTab as "desktop" | "tablet" | "mobile",
    });
    revalidatePath("/settings");
    return { ok: true, message: "Settings saved." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save settings.",
    };
  }
}
