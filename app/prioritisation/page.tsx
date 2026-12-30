import { Suspense } from "react";
import { connection } from "next/server";
import { getOrdersWithTiming } from "@/lib/orders-service";
import { AppShell } from "../components/app-shell";
import { PrioritisationView } from "../components/prioritisation-view";

async function PrioritisationContent() {
  await connection();
  const data = await getOrdersWithTiming();

  return (
    <PrioritisationView
      initialOrders={data.orders}
      todayFormatted={data.todayFormatted}
    />
  );
}

export default function PrioritisationPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-surface p-8 text-sm text-muted">
            Calculating today&apos;s top 10 orders...
          </div>
        }
      >
        <PrioritisationContent />
      </Suspense>
    </AppShell>
  );
}
