"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  ClipboardList,
  Star,
  UserCheck,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Orders", icon: ClipboardList },
  { href: "/prioritisation", label: "Prioritisation", icon: Star },
  { href: "/track", label: "Customer Track", icon: UserCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-border bg-surface px-4 py-4 md:w-60 md:border-r md:border-b-0 md:px-4 md:py-6">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6C5CE7] text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight">
                PaperTrail
              </span>
            </div>
          </Link>

          <nav className="flex flex-row gap-1 overflow-x-auto md:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary-soft text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 flex items-center gap-2.5 border-t border-border pt-4 md:mt-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6C5CE7] text-xs font-semibold text-white">
            O
          </div>
          <div className="leading-tight">
            <p className="text-xs font-semibold">Operations</p>
            <p className="text-[11px] text-muted">Internal View</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
