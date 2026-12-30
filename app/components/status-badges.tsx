import { STAGE_LABELS } from "@/lib/config";
import type { OrderStage, ServiceType } from "@/lib/generated/prisma/client";

const SERVICE_STYLES: Record<ServiceType, string> = {
  POLICE_CERT:
    "bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50",
  APOSTILLE:
    "bg-purple-50 text-purple-700 border-purple-200/70 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/50",
  FINGERPRINT:
    "bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50",
};

const STAGE_STYLES: Record<OrderStage, { pill: string; dot: string }> = {
  RECEIVED: {
    pill: "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300",
    dot: "bg-slate-400 dark:bg-zinc-400",
  },
  DOCS_CHECKED: {
    pill: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
    dot: "bg-violet-500",
  },
  SUBMITTED: {
    pill: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  ISSUED: {
    pill: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
    dot: "bg-teal-500",
  },
  DELIVERED: {
    pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    dot: "bg-emerald-600",
  },
  ON_HOLD: {
    pill: "bg-[#EDEBFF] text-[#6C5CE7] dark:bg-violet-950/70 dark:text-violet-300",
    dot: "bg-[#6C5CE7]",
  },
};

export function ServiceBadge({ service }: { service: ServiceType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight ${SERVICE_STYLES[service]}`}
    >
      {service}
    </span>
  );
}

export function StageBadge({ stage }: { stage: OrderStage }) {
  const style = STAGE_STYLES[stage];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {STAGE_LABELS[stage]}
    </span>
  );
}

export function TimingStatusBadge({
  isLate,
  isAtRisk,
  stage,
}: {
  isLate: boolean;
  isAtRisk: boolean;
  stage: OrderStage;
}) {
  if (stage === "DELIVERED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Delivered
      </span>
    );
  }

  if (isLate) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
        <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
        Late
      </span>
    );
  }

  if (isAtRisk) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        At Risk
      </span>
    );
  }

  return (
    <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
      —
    </span>
  );
}
