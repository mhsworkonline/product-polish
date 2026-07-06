"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Settings,
  Sparkles,
  Zap,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "New Audit", icon: Zap, exact: true },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: false },
  { href: "/settings", label: "Settings", icon: Settings, exact: false },
];

function NavLinks({ orientation }: { orientation: "vertical" | "horizontal" }) {
  const pathname = usePathname();
  return (
    <nav
      className={cn(
        "flex gap-1",
        orientation === "vertical" ? "flex-col" : "flex-row",
      )}
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 md:flex">
        <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary">
            <Sparkles className="size-4.5 text-sidebar-primary-foreground" aria-hidden />
          </span>
          <span className="text-base font-semibold tracking-tight text-white">
            Product Polish
          </span>
        </Link>
        <NavLinks orientation="vertical" />
        <div className="mt-auto px-2 text-xs leading-relaxed text-sidebar-foreground/50">
          Deterministic website quality audits.
          <br />
          No AI at runtime.
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-sidebar-border bg-sidebar px-4 py-2 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary">
            <Sparkles className="size-4 text-sidebar-primary-foreground" aria-hidden />
          </span>
          <span className="text-sm font-semibold text-white">Product Polish</span>
        </Link>
        <NavLinks orientation="horizontal" />
      </div>
    </>
  );
}
