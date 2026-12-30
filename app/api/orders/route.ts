import { NextRequest, NextResponse } from "next/server";
import { getOrdersWithTiming, type OrdersFilter } from "@/lib/orders-service";
import type { OrderStage } from "@/lib/generated/prisma/client";

const VALID_STAGES = new Set<string>([
  "ALL",
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
  "ON_HOLD",
]);

const VALID_STATUSES = new Set<string>([
  "ALL",
  "LATE",
  "AT_RISK",
  "LATE_OR_AT_RISK",
  "ON_TRACK",
]);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const rawStage = (searchParams.get("stage") ?? "ALL").toUpperCase();
    const rawStatus = (searchParams.get("status") ?? "ALL").toUpperCase();
    const q = searchParams.get("q") ?? "";

    const stage = VALID_STAGES.has(rawStage)
      ? (rawStage as OrderStage | "ALL")
      : "ALL";
    const status = VALID_STATUSES.has(rawStatus)
      ? (rawStatus as OrdersFilter["status"])
      : "ALL";

    const data = await getOrdersWithTiming({ stage, status, q });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}
