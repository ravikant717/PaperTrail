"use client";

import { useMemo, useState } from "react";
import {
  AlarmClock,
  AlertTriangle,
  Calendar,
  Layers,
  MoreHorizontal,
  PauseCircle,
  Search,
} from "lucide-react";
import { STAGE_LABELS } from "@/lib/config";
import type { OrderStage } from "@/lib/generated/prisma/client";
import type { OrderDTO, OrdersQueryResult } from "@/lib/orders-service";
import {
  ServiceBadge,
  StageBadge,
  TimingStatusBadge,
} from "./status-badges";
import { ThemeToggle } from "./theme-toggle";
import { OrderDrawer } from "./order-drawer";

type StatusFilter = "ALL" | "LATE" | "AT_RISK" | "LATE_OR_AT_RISK" | "ON_TRACK";

const STAGE_OPTIONS: { value: OrderStage | "ALL"; label: string }[] = [
  { value: "ALL", label: "All Stages" },
  { value: "RECEIVED", label: STAGE_LABELS.RECEIVED },
  { value: "DOCS_CHECKED", label: STAGE_LABELS.DOCS_CHECKED },
  { value: "SUBMITTED", label: STAGE_LABELS.SUBMITTED },
  { value: "ISSUED", label: STAGE_LABELS.ISSUED },
  { value: "DELIVERED", label: STAGE_LABELS.DELIVERED },
  { value: "ON_HOLD", label: STAGE_LABELS.ON_HOLD },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All Status (Late / At Risk)" },
  { value: "LATE_OR_AT_RISK", label: "Late or At Risk" },
  { value: "LATE", label: "Late" },
  { value: "AT_RISK", label: "At Risk" },
  { value: "ON_TRACK", label: "On Track" },
];

export function OrdersDashboard({
  initialData,
}: {
  initialData: OrdersQueryResult;
}) {
  const [orders, setOrders] = useState<OrderDTO[]>(initialData.orders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<OrderStage | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const summary = useMemo(
    () => ({
      openCount: orders.filter((o) => o.stage !== "DELIVERED").length,
      lateCount: orders.filter((o) => o.isLate).length,
      atRiskCount: orders.filter((o) => o.isAtRisk).length,
      onHoldCount: orders.filter((o) => o.stage === "ON_HOLD").length,
    }),
    [orders]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  function handleOrderUpdated(updated: OrderDTO) {
    setOrders((prev) =>
      prev.map((o) => (o.id === updated.id ? updated : o))
    );
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (stageFilter !== "ALL" && order.stage !== stageFilter) {
        return false;
      }

      if (statusFilter === "LATE" && !order.isLate) return false;
      if (statusFilter === "AT_RISK" && !order.isAtRisk) return false;
      if (
        statusFilter === "LATE_OR_AT_RISK" &&
        !order.isLate &&
        !order.isAtRisk
      ) {
        return false;
      }
      if (statusFilter === "ON_TRACK" && (order.isLate || order.isAtRisk)) {
        return false;
      }

      if (q) {
        const hay =
          `${order.reference} ${order.customerName} ${order.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [orders, search, stageFilter, statusFilter]);

  const hasActiveFilters =
    search.trim() !== "" || stageFilter !== "ALL" || statusFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setStageFilter("ALL");
    setStatusFilter("ALL");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
          <p className="text-sm text-muted">
            Track and manage document orders.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs dark:text-zinc-200">
            <Calendar className="h-3.5 w-3.5 text-muted" />
            <span>Today: {initialData.todayFormatted}</span>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={clearFilters}
          className="flex items-center gap-3.5 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Open Orders</p>
            <p className="text-2xl font-semibold tracking-tight">
              {summary.openCount}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStageFilter("ALL");
            setStatusFilter(statusFilter === "LATE" ? "ALL" : "LATE");
          }}
          className={`flex items-center gap-3.5 rounded-xl border bg-surface p-4 text-left transition-colors cursor-pointer ${
            statusFilter === "LATE"
              ? "border-red-400 ring-1 ring-red-400/30"
              : "border-border hover:border-slate-300 dark:hover:border-zinc-700"
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <AlarmClock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Late</p>
            <p className="text-2xl font-semibold tracking-tight">
              {summary.lateCount}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStageFilter("ALL");
            setStatusFilter(statusFilter === "AT_RISK" ? "ALL" : "AT_RISK");
          }}
          className={`flex items-center gap-3.5 rounded-xl border bg-surface p-4 text-left transition-colors cursor-pointer ${
            statusFilter === "AT_RISK"
              ? "border-amber-400 ring-1 ring-amber-400/30"
              : "border-border hover:border-slate-300 dark:hover:border-zinc-700"
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">At Risk</p>
            <p className="text-2xl font-semibold tracking-tight">
              {summary.atRiskCount}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL");
            setStageFilter(stageFilter === "ON_HOLD" ? "ALL" : "ON_HOLD");
          }}
          className={`flex items-center gap-3.5 rounded-xl border bg-surface p-4 text-left transition-colors cursor-pointer ${
            stageFilter === "ON_HOLD"
              ? "border-[#6C5CE7] ring-1 ring-[#6C5CE7]/30"
              : "border-border hover:border-slate-300 dark:hover:border-zinc-700"
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EDEBFF] text-[#6C5CE7] dark:bg-violet-950/60 dark:text-violet-300">
            <PauseCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">On Hold</p>
            <p className="text-2xl font-semibold tracking-tight">
              {summary.onHoldCount}
            </p>
          </div>
        </button>
      </div>

      {/* Filter Bar + Table Card */}
      <div className="rounded-xl border border-border bg-surface shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by reference, name or email..."
              aria-label="Search orders"
              className="h-9 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted focus:border-[#6C5CE7] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={stageFilter}
              onChange={(e) =>
                setStageFilter(e.target.value as OrderStage | "ALL")
              }
              aria-label="Filter by stage"
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-[#6C5CE7] focus:outline-none"
            >
              {STAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter by late or at risk status"
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-[#6C5CE7] focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-9 px-2 text-sm font-medium text-[#6C5CE7] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted">
                <th className="py-3 pr-4 pl-5">Reference</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="py-3 pr-5 pl-4 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-muted"
                  >
                    No orders match the current filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 cursor-pointer"
                  >
                    <td className="py-3.5 pr-4 pl-5 font-mono text-xs font-semibold text-[#6C5CE7]">
                      {order.reference}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-foreground">
                        {order.customerName}
                      </div>
                      <div className="text-xs text-muted">{order.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <ServiceBadge service={order.service} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StageBadge stage={order.stage} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                      {order.dueDateFormatted}
                    </td>
                    <td className="px-4 py-3.5">
                      <TimingStatusBadge
                        isLate={order.isLate}
                        isAtRisk={order.isAtRisk}
                        stage={order.stage}
                      />
                    </td>
                    <td className="py-3.5 pr-5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrderId(order.id);
                        }}
                        aria-label={`Inspect ${order.reference}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-slate-100 hover:text-foreground dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted">
          <span>
            Showing {filteredOrders.length} of {orders.length} orders
          </span>
          <span>Working days: Mon–Fri (Day 1 = next working day)</span>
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
