"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  PauseCircle,
  Play,
  User,
  X,
} from "lucide-react";
import {
  SERVICE_LABELS,
  SERVICE_TARGET_DAYS,
  STAGE_LABELS,
} from "@/lib/config";
import type { OrderStage } from "@/lib/generated/prisma/client";
import type { OrderDTO } from "@/lib/orders-service";
import { getNextStage } from "@/lib/order-rules";
import { StageBadge, TimingStatusBadge } from "./status-badges";

interface OrderEventDTO {
  id: string;
  action: string;
  fromStage: OrderStage | null;
  toStage: OrderStage;
  reason: string | null;
  actorName: string;
  createdAt: string;
}

const ACTOR_STORAGE_KEY = "papertrail_actor_name";

function formatEventTitle(event: OrderEventDTO): string {
  switch (event.action) {
    case "STAGE_ADVANCED":
      return event.fromStage
        ? `${STAGE_LABELS[event.fromStage]} → ${STAGE_LABELS[event.toStage]}`
        : `Moved to ${STAGE_LABELS[event.toStage]}`;
    case "PUT_ON_HOLD":
      return event.fromStage
        ? `Put on hold (from ${STAGE_LABELS[event.fromStage]})`
        : "Put on hold";
    case "RELEASED_FROM_HOLD":
      return `Released from hold → ${STAGE_LABELS[event.toStage]}`;
    case "IMPORTED":
      return `Imported (${STAGE_LABELS[event.toStage]})`;
    default:
      return event.action;
  }
}

function formatEventTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function OrderDrawer({
  order,
  onClose,
  onOrderUpdated,
}: {
  order: OrderDTO;
  onClose: () => void;
  onOrderUpdated: (updated: OrderDTO) => void;
}) {
  const [actorName, setActorName] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(ACTOR_STORAGE_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [holdOpen, setHoldOpen] = useState(false);
  const [holdReason, setHoldReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"history" | "details">("history");
  const [events, setEvents] = useState<OrderEventDTO[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      setLoadingHistory(true);
      try {
        const res = await fetch(`/api/orders/${order.id}/history`);
        const data = await res.json();
        if (!cancelled && res.ok && Array.isArray(data.events)) {
          setEvents(data.events);
        }
      } catch {
        // Keep empty history on transient error
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    }
    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [order.id, order.stage]);

  function persistActorName(name: string) {
    setActorName(name);
    try {
      window.localStorage.setItem(ACTOR_STORAGE_KEY, name);
    } catch {
      // Ignore storage access errors
    }
  }

  async function callAction(
    endpoint: "advance" | "hold" | "release",
    payload: Record<string, unknown>
  ) {
    setError(null);
    if (!actorName.trim()) {
      setError("Please enter your name before making a change.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, actorName: actorName.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update order.");
        return;
      }

      setHoldOpen(false);
      setHoldReason("");
      onOrderUpdated(data.order);
    } catch {
      setError("Network error while updating order.");
    } finally {
      setSubmitting(false);
    }
  }

  const nextStage = getNextStage(order.stage);
  const targetDays = SERVICE_TARGET_DAYS[order.service];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-label={`Order ${order.reference} details`}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-surface p-6 shadow-xl"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-mono text-xl font-semibold tracking-tight">
              {order.reference}
            </h2>
            <StageBadge stage={order.stage} />
            <TimingStatusBadge
              isLate={order.isLate}
              isAtRisk={order.isAtRisk}
              stage={order.stage}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-md p-1 text-muted transition-colors hover:bg-slate-100 hover:text-foreground dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Customer */}
        <div className="mt-4 flex items-start gap-2.5">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <div>
            <p className="text-sm font-semibold">{order.customerName}</p>
            <p className="text-xs text-muted">{order.email}</p>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-border bg-background/60 p-4 text-xs">
          <div>
            <p className="text-muted">Service</p>
            <p className="mt-0.5 font-medium text-foreground">
              {SERVICE_LABELS[order.service]}
            </p>
          </div>
          <div>
            <p className="text-muted">Received</p>
            <p className="mt-0.5 font-medium text-foreground">
              {order.receivedOnFormatted}
            </p>
          </div>
          <div>
            <p className="text-muted">Target</p>
            <p className="mt-0.5 font-medium text-foreground">
              {targetDays} working days
            </p>
          </div>
          <div>
            <p className="text-muted">Due date</p>
            <p className="mt-0.5 font-medium text-foreground">
              {order.dueDateFormatted}
            </p>
          </div>
        </div>

        {/* Current Status Box */}
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Current status
          </h3>
          <div className="mt-2 flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <PauseCircle className="h-4 w-4" />
            </div>
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-foreground">
                {STAGE_LABELS[order.stage]}
              </p>
              <p className="text-muted">Since {order.stageSinceFormatted}</p>
              {order.stage === "ON_HOLD" && (
                <>
                  {order.heldFrom && (
                    <p className="mt-1 text-muted">
                      Returns to:{" "}
                      <span className="font-medium text-foreground">
                        {STAGE_LABELS[order.heldFrom]}
                      </span>
                    </p>
                  )}
                  <p className="mt-0.5 text-foreground">
                    <span className="font-medium">Reason:</span>{" "}
                    {order.holdReason ?? "No reason recorded"}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Actor Name + Actions */}
        <div className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="actor-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Your name (for audit log)
            </label>
            <input
              id="actor-name-input"
              type="text"
              value={actorName}
              onChange={(e) => persistActorName(e.target.value)}
              placeholder="e.g. Priya / Ops Lead"
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted focus:border-[#6C5CE7] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            {order.stage === "ON_HOLD" ? (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => callAction("release", {})}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#6C5CE7] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#5b4bd6] disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Take off hold
                </button>
                <button
                  type="button"
                  disabled
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-muted opacity-60 cursor-not-allowed"
                >
                  Move to next stage
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : order.stage === "DELIVERED" ? (
              <button
                type="button"
                disabled
                className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-muted opacity-70 cursor-not-allowed"
              >
                Delivered (Final stage)
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={submitting || !nextStage}
                  onClick={() => callAction("advance", {})}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#6C5CE7] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#5b4bd6] disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    Move to {nextStage ? STAGE_LABELS[nextStage] : "next"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setHoldOpen((prev) => !prev);
                    setError(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <PauseCircle className="h-4 w-4" />
                  Put on hold
                </button>
              </>
            )}
          </div>

          {holdOpen && order.stage !== "ON_HOLD" && order.stage !== "DELIVERED" && (
            <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3">
              <label
                htmlFor="hold-reason-input"
                className="block text-xs font-medium text-foreground"
              >
                Reason for hold (required)
              </label>
              <textarea
                id="hold-reason-input"
                rows={2}
                value={holdReason}
                onChange={(e) => setHoldReason(e.target.value)}
                placeholder="e.g. Passport scan unreadable"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-[#6C5CE7] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHoldOpen(false);
                    setHoldReason("");
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => callAction("hold", { reason: holdReason })}
                  className="rounded-lg bg-[#6C5CE7] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b4bd6] disabled:opacity-50 cursor-pointer"
                >
                  Confirm hold
                </button>
              </div>
            </div>
          )}
        </div>

        {/* History / Details Tabs */}
        <div className="mt-6 flex border-b border-border text-sm">
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`border-b-2 px-4 py-2 font-medium transition-colors cursor-pointer ${
              activeTab === "history"
                ? "border-[#6C5CE7] text-[#6C5CE7]"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`border-b-2 px-4 py-2 font-medium transition-colors cursor-pointer ${
              activeTab === "details"
                ? "border-[#6C5CE7] text-[#6C5CE7]"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            Details
          </button>
        </div>

        <div className="mt-4 flex-1">
          {activeTab === "history" ? (
            loadingHistory ? (
              <p className="text-xs text-muted">Loading history...</p>
            ) : events.length === 0 ? (
              <p className="text-xs text-muted">No history events recorded.</p>
            ) : (
              <ul className="space-y-4">
                {events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3 text-xs">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6C5CE7]" />
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {formatEventTitle(event)}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted">
                          {formatEventTimestamp(event.createdAt)}
                        </span>
                      </div>
                      {event.reason && (
                        <p className="mt-0.5 text-muted">{event.reason}</p>
                      )}
                      <p className="mt-0.5 text-[11px] text-muted">
                        by {event.actorName}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted">Needed by customer</dt>
                <dd className="font-medium text-foreground">
                  {order.neededByFormatted ?? "Not specified"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Working days until due</dt>
                <dd className="font-medium text-foreground">
                  {order.workingDaysUntilDue}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Stage since</dt>
                <dd className="font-medium text-foreground">
                  {order.stageSinceFormatted}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Held from</dt>
                <dd className="font-medium text-foreground">
                  {order.heldFrom ? STAGE_LABELS[order.heldFrom] : "—"}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </aside>
    </div>
  );
}
