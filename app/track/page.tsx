import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { ThemeToggle } from "../components/theme-toggle";
import { TrackOrderClient } from "../components/track-order-client";

export default function TrackPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-8">
          <Link href="/track" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6C5CE7] text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight">
              PaperTrail
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Operations</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="px-4 py-10 sm:px-8 sm:py-14">
        <TrackOrderClient />
      </main>
    </div>
  );
}
