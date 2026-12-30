import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { getAppNow, getAppToday } from "./dates";
import { enrichOrder, type OrderDTO } from "./orders-service";
import {
  OrderRuleError,
  validateAdvance,
  validateHold,
  validateRelease,
} from "./order-rules";

export async function parseJsonBody(
  request: Request
): Promise<Record<string, unknown>> {
  try {
    const data = await request.json();
    if (!data || typeof data !== "object") {
      throw new OrderRuleError("Invalid JSON request body.", 400);
    }
    return data as Record<string, unknown>;
  } catch (err) {
    if (err instanceof OrderRuleError) throw err;
    throw new OrderRuleError("Invalid JSON request body.", 400);
  }
}

export function handleMutationError(error: unknown) {
  if (error instanceof OrderRuleError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }
  console.error("Order mutation failed:", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}

export async function advanceOrder(
  orderId: string,
  actorName: unknown
): Promise<OrderDTO> {
  const today = getAppToday();

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new OrderRuleError("Order not found.", 404);
    }

    const { fromStage, toStage, actorName: actor } = validateAdvance(
      order,
      actorName
    );

    const saved = await tx.order.update({
      where: { id: order.id },
      data: {
        stage: toStage,
        stageSince: today,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        action: "STAGE_ADVANCED",
        fromStage,
        toStage,
        actorName: actor,
        createdAt: getAppNow(),
      },
    });

    return saved;
  });

  return enrichOrder(updated, today);
}

export async function holdOrder(
  orderId: string,
  reason: unknown,
  actorName: unknown
): Promise<OrderDTO> {
  const today = getAppToday();

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new OrderRuleError("Order not found.", 404);
    }

    const {
      fromStage,
      toStage,
      heldFrom,
      reason: cleanReason,
      actorName: actor,
    } = validateHold(order, reason, actorName);

    const saved = await tx.order.update({
      where: { id: order.id },
      data: {
        stage: toStage,
        stageSince: today,
        heldFrom,
        holdReason: cleanReason,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        action: "PUT_ON_HOLD",
        fromStage,
        toStage,
        reason: cleanReason,
        actorName: actor,
        createdAt: getAppNow(),
      },
    });

    return saved;
  });

  return enrichOrder(updated, today);
}

export async function releaseOrder(
  orderId: string,
  actorName: unknown
): Promise<OrderDTO> {
  const today = getAppToday();

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new OrderRuleError("Order not found.", 404);
    }

    const { fromStage, toStage, actorName: actor } = validateRelease(
      order,
      actorName
    );

    const saved = await tx.order.update({
      where: { id: order.id },
      data: {
        stage: toStage,
        stageSince: today,
        heldFrom: null,
        holdReason: null,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        action: "RELEASED_FROM_HOLD",
        fromStage,
        toStage,
        actorName: actor,
        createdAt: getAppNow(),
      },
    });

    return saved;
  });

  return enrichOrder(updated, today);
}
