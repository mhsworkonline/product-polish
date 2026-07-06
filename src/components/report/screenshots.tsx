"use client";

import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import type { ScreenshotRow } from "@/lib/db";

const DEVICE_META = {
  desktop: { label: "Desktop", icon: Monitor, size: "1440 × 900" },
  tablet: { label: "Tablet", icon: Tablet, size: "768 × 1024" },
  mobile: { label: "Mobile", icon: Smartphone, size: "375 × 812" },
} as const;

export function ScreenshotTabs({
  screenshots,
  defaultDevice,
}: {
  screenshots: Pick<ScreenshotRow, "device" | "public_url" | "width" | "height">[];
  defaultDevice?: "desktop" | "tablet" | "mobile";
}) {
  if (screenshots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Screenshots are no longer available for this audit (they are retained
        for 30 days).
      </p>
    );
  }
  const order = ["desktop", "tablet", "mobile"] as const;
  const sorted = order
    .map((d) => screenshots.find((s) => s.device === d))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const initial =
    defaultDevice && sorted.some((s) => s.device === defaultDevice)
      ? defaultDevice
      : sorted[0].device;

  return (
    <Tabs defaultValue={initial}>
      <TabsList>
        {sorted.map((s) => {
          const meta = DEVICE_META[s.device];
          return (
            <TabsTrigger key={s.device} value={s.device} className="gap-1.5">
              <meta.icon className="size-3.5" aria-hidden />
              {meta.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {sorted.map((s) => {
        const meta = DEVICE_META[s.device];
        return (
          <TabsContent key={s.device} value={s.device}>
            <figure className="overflow-hidden rounded-xl border border-border">
              <Image
                src={s.public_url}
                alt={`${meta.label} screenshot of the audited page (${meta.size})`}
                width={s.width}
                height={s.height}
                className="h-auto w-full"
                unoptimized
              />
              <figcaption className="border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                {meta.label} viewport · {meta.size}
              </figcaption>
            </figure>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
