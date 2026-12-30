import { Suspense } from "react";
import { connection } from "next/server";
import { getOrdersWithTiming } from "@/lib/orders-service";
import { AppShell } from "./components/app-shell";
import { OrdersDashboard } from "./components/orders-dashboard";

async function OrdersContent() {
  await connection();
  const initialData = await getOrdersWithTiming();
  return <OrdersDashboard initialData={initialData} />;
}

export default function HomePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-surface p-8 text-sm text-muted">
            Loading orders...
          </div>
        }
      >
        <OrdersContent />
      </Suspense>
    </AppShell>
  );
}
