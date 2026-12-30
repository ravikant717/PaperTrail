import { prisma } from "./prisma";
import { APP_TODAY_ISO } from "./config";
import {
  computeOrderTiming,
  formatDisplayDate,
  getAppToday,
  toIsoDate,
} from "./dates";
import type { OrderStage, ServiceType } from "./generated/prisma/client";

export interface OrderDTO {
  id: string;
  reference: string;
  customerName: string;
  email: string;
  service: ServiceType;
  receivedOnIso: string;
  receivedOnFormatted: string;
  stage: OrderStage;
  stageSinceIso: string;
  stageSinceFormatted: string;
  neededByIso: string | null;
  neededByFormatted: string | null;
  heldFrom: OrderStage | null;
  holdReason: string | null;
  dueDateIso: string;
  dueDateFormatted: string;
  workingDaysUntilDue: number;
  isLate: boolean;
  isAtRisk: boolean;
}

export interface OrdersSummary {
  openCount: number;
  lateCount: number;
  atRiskCount: number;
  onHoldCount: number;
  totalCount: number;
}

export interface OrdersQueryResult {
  todayIso: string;
  todayFormatted: string;
  summary: OrdersSummary;
  orders: OrderDTO[];
}

export interface OrdersFilter {
  stage?: OrderStage | "ALL";
  status?: "ALL" | "LATE" | "AT_RISK" | "LATE_OR_AT_RISK" | "ON_TRACK";
  q?: string;
}

export function enrichOrder(
  row: {
    id: string;
    reference: string;
    customerName: string;
    email: string;
    service: ServiceType;
    receivedOn: Date;
    stage: OrderStage;
    stageSince: Date;
    neededBy: Date | null;
    heldFrom: OrderStage | null;
    holdReason: string | null;
  },
  today: Date = getAppToday()
): OrderDTO {
  const timing = computeOrderTiming(
    row.service,
    row.receivedOn,
    row.stage,
    today
  );

  return {
    id: row.id,
    reference: row.reference,
    customerName: row.customerName,
    email: row.email,
    service: row.service,
    receivedOnIso: toIsoDate(row.receivedOn),
    receivedOnFormatted: formatDisplayDate(row.receivedOn),
    stage: row.stage,
    stageSinceIso: toIsoDate(row.stageSince),
    stageSinceFormatted: formatDisplayDate(row.stageSince),
    neededByIso: row.neededBy ? toIsoDate(row.neededBy) : null,
    neededByFormatted: row.neededBy ? formatDisplayDate(row.neededBy) : null,
    heldFrom: row.heldFrom,
    holdReason: row.holdReason,
    ...timing,
  };
}

export async function getOrdersWithTiming(
  filter: OrdersFilter = {}
): Promise<OrdersQueryResult> {
  const today = getAppToday();
  const rows = await prisma.order.findMany({
    orderBy: { reference: "asc" },
  });

  const enriched: OrderDTO[] = rows.map((row) => enrichOrder(row, today));

  const summary: OrdersSummary = {
    openCount: enriched.filter((o) => o.stage !== "DELIVERED").length,
    lateCount: enriched.filter((o) => o.isLate).length,
    atRiskCount: enriched.filter((o) => o.isAtRisk).length,
    onHoldCount: enriched.filter((o) => o.stage === "ON_HOLD").length,
    totalCount: enriched.length,
  };

  const search = filter.q?.trim().toLowerCase() ?? "";

  const filtered = enriched.filter((order) => {
    if (filter.stage && filter.stage !== "ALL" && order.stage !== filter.stage) {
      return false;
    }

    if (filter.status && filter.status !== "ALL") {
      if (filter.status === "LATE" && !order.isLate) return false;
      if (filter.status === "AT_RISK" && !order.isAtRisk) return false;
      if (
        filter.status === "LATE_OR_AT_RISK" &&
        !order.isLate &&
        !order.isAtRisk
      ) {
        return false;
      }
      if (filter.status === "ON_TRACK" && (order.isLate || order.isAtRisk)) {
        return false;
      }
    }

    if (search) {
      const hay = `${order.reference} ${order.customerName} ${order.email}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }

    return true;
  });

  return {
    todayIso: APP_TODAY_ISO,
    todayFormatted: formatDisplayDate(today),
    summary,
    orders: filtered,
  };
}
