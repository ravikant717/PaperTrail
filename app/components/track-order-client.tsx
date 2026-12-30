"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  FileText,
  PauseCircle,
} from "lucide-react";

interface TrackedOrder {
  reference: string;
  serviceLabel: string;
  stage: string;
  isOnHold: boolean;
  isDelivered: boolean;
  currentStepIndex: number;
  estimatedByFormatted: string;
  receivedOnFormatted: string;
  stageSinceFormatted: string;
  message: string;
}

const CUSTOMER_STEPS = [
  { key: "RECEIVED", label: "Received" },
  { key: "DOCS_CHECKED", label: "Documents checked" },
  { key: "SUBMITTED", label: "Submitted" },
  { key: "ISSUED", label: "Issued" },
  { key: "DELIVERED", label: "Delivered" },
];

export function TrackOrderClient() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!reference.trim() || !email.trim()) {
      setError("Please enter both your order reference and email address.");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        reference: reference.trim(),
        email: email.trim(),
      });
      const res = await fetch(`/api/track?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setOrder(null);
        setError(data.error ?? "Unable to find your order.");
        return;
      }

      setOrder(data.order);
    } catch {
      setOrder(null);
      setError("Network error while checking your order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center sm:text-left">
        <h1 className="text-3xl font-semibold tracking-tight">
          Track your order
        </h1>
        <p className="mt-1 text-sm text-muted">
          Get the latest status of your document request.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-surface p-5 shadow-2xs"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="track-reference"
              className="block text-xs font-medium text-muted"
            >
              Order reference
            </label>
            <input
              id="track-reference"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="PT-1001"
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground placeholder:text-muted focus:border-[#6C5CE7] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="track-email"
              className="block text-xs font-medium text-muted"
            >
              Email
            </label>
            <input
              id="track-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="asha.menon@example.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted focus:border-[#6C5CE7] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6C5CE7] px-5 text-sm font-medium text-white transition-colors hover:bg-[#5b4bd6] disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? "Checking..." : "Track Order"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}
      </form>

      {/* Order Status Card */}
      {order && (
        <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-6">
          {/* Card Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-semibold">
                    {order.reference}
                  </span>
                  {order.isOnHold ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EDEBFF] px-2.5 py-0.5 text-xs font-medium text-[#6C5CE7] dark:bg-violet-950/70 dark:text-violet-300">
                      <PauseCircle className="h-3 w-3" />
                      On Hold
                    </span>
                  ) : order.isDelivered ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Delivered
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                      In Progress
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted">{order.serviceLabel}</p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-muted">
                {order.isDelivered
                  ? "Delivered on"
                  : order.isOnHold
                  ? "Target date"
                  : "Estimated by"}
              </p>
              <p className="text-sm font-semibold text-foreground">
                {order.estimatedByFormatted}
              </p>
            </div>
          </div>

          {/* 5-Step Progress Stepper */}
          <div className="relative pt-2">
            <div className="grid grid-cols-5 gap-2">
              {CUSTOMER_STEPS.map((step, index) => {
                const isCompleted =
                  order.isDelivered || index < order.currentStepIndex;
                const isCurrent =
                  !order.isDelivered && index === order.currentStepIndex;

                return (
                  <div
                    key={step.key}
                    className="relative flex flex-col items-center text-center"
                  >
                    {/* Connector Line */}
                    {index < CUSTOMER_STEPS.length - 1 && (
                      <div
                        className={`absolute top-3.5 left-1/2 h-0.5 w-full ${
                          index < order.currentStepIndex || order.isDelivered
                            ? "bg-emerald-500"
                            : "bg-border"
                        }`}
                      />
                    )}

                    {/* Step Circle */}
                    <div
                      className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                        isCompleted
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : isCurrent
                          ? order.isOnHold
                            ? "border-[#6C5CE7] bg-[#EDEBFF] text-[#6C5CE7] dark:bg-violet-950 dark:text-violet-300"
                            : "border-[#6C5CE7] bg-surface text-[#6C5CE7]"
                          : "border-border bg-surface text-muted"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : isCurrent ? (
                        <span className="h-2 w-2 rounded-full bg-[#6C5CE7]" />
                      ) : null}
                    </div>

                    <span
                      className={`mt-2 text-[11px] leading-tight ${
                        isCurrent || isCompleted
                          ? "font-semibold text-foreground"
                          : "text-muted"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plain-English Explanation Box */}
          <div className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft/50 p-4 dark:bg-violet-950/20">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-[#6C5CE7] shadow-2xs">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-foreground">
                What&apos;s happening now?
              </p>
              <p className="mt-0.5 text-slate-600 dark:text-zinc-300">
                {order.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
