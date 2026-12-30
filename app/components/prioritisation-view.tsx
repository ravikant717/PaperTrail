"use client";

import { useMemo, useState } from "react";
import { Calendar, HelpCircle, Star } from "lucide-react";
import { pickTopOrders, type PriorityTone } from "@/lib/prioritise";
import type { OrderDTO } from "@/lib/orders-service";
import { StageBadge } from "./status-badges";
import { OrderDrawer } from "./order-drawer";
import { ThemeToggle } from "./theme-toggle";

const TONE_STYLES: Record<PriorityTone, string> = {
  danger:
    "bg-red-50 text-red-700 border-red-200/70 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900/50",
  warning:
    "bg-amber-50 text-amber-800 border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/50",
  info: "bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/50",
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200/70 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
};

export function PrioritisationView({
  initialOrders,
  todayFormatted,
}: {
  initialOrders: OrderDTO[];
  todayFormatted: string;
}) {
  const [orders, setOrders] = useState<OrderDTO[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const topOrders = useMemo(() => pickTopOrders(orders, 10), [orders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  function handleOrderUpdated(updated: OrderDTO) {
    setOrders((prev) =>
      prev.map((o) => (o.id === updated.id ? updated : o))
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Star className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              What to work on next?
            </h1>
            <p className="text-sm text-muted">
              Top 10 orders to focus on today, based on due date, lateness and
              customer need.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs dark:text-zinc-200">
            <Calendar className="h-3.5 w-3.5 text-muted" />
            <span>Today: {todayFormatted}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowHowItWorks((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-muted" />
            <span>How it works?</span>
          </button>

          <ThemeToggle />
        </div>
      </div>

      {showHowItWorks && (
        <div className="rounded-xl border border-border bg-primary-soft/40 p-4 text-xs leading-relaxed text-slate-700 dark:bg-violet-950/20 dark:text-zinc-300">
          <p className="font-semibold text-foreground">
            How the 9 AM Top 10 queue is picked
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              <strong>Late &amp; Due Soon first:</strong> Overdue orders rank
              highest (sorted by working days late), followed by orders due
              today or within the next 2 working days.
            </li>
            <li>
              <strong>Customer deadlines:</strong> Orders with an upcoming{" "}
              <code>neededBy</code> date receive an urgency boost.
            </li>
            <li>
              <strong>Quick wins:</strong> <code>ISSUED</code> orders needing
              only final delivery get a small boost to clear the queue.
            </li>
            <li>
              <strong>Actionability:</strong> <code>ON_HOLD</code> orders are
              deprioritized compared to equally urgent active orders, since they
              often await external input—unless already late.
            </li>
          </ul>
        </div>
      )}

      {/* Ranked Table */}
      <div className="rounded-xl border border-border bg-surface shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted">
                <th className="w-12 py-3 pr-3 pl-5">#</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="py-3 pr-5 pl-4">Why this is prioritised</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-muted"
                  >
                    All orders are delivered! Nothing to work on right now.
                  </td>
                </tr>
              ) : (
                topOrders.map(({ rank, order, reason, tone }) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 cursor-pointer"
                  >
                    <td className="py-3.5 pr-3 pl-5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                      {rank}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#6C5CE7]">
                      {order.reference}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      {order.customerName}
                    </td>
                    <td className="px-4 py-3.5">
                      <StageBadge stage={order.stage} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                      {order.dueDateFormatted}
                    </td>
                    <td className="py-3.5 pr-5 pl-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_STYLES[tone]}`}
                      >
                        {reason}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted">
          <span>
            Showing top {topOrders.length} of{" "}
            {orders.filter((o) => o.stage !== "DELIVERED").length} open orders
          </span>
          <span>Click any row to update stage or inspect history</span>
        </div>
      </div>

      {selectedOrder && (
        <OrderDrawer
          key={selectedOrder.id}
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={handleOrderUpdated}
        />
      )}
    </div>
  );
}
