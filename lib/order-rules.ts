import { STAGE_SEQUENCE } from "./config";
import type { OrderStage } from "./generated/prisma/client";

export class OrderRuleError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "OrderRuleError";
    this.status = status;
  }
}

export function getNextStage(stage: OrderStage): OrderStage | null {
  if (stage === "ON_HOLD" || stage === "DELIVERED") {
    return null;
  }
  const index = STAGE_SEQUENCE.indexOf(stage);
  if (index === -1 || index >= STAGE_SEQUENCE.length - 1) {
    return null;
  }
  return STAGE_SEQUENCE[index + 1];
}

export function requireActorName(actorName: unknown): string {
  if (typeof actorName !== "string" || actorName.trim().length === 0) {
    throw new OrderRuleError(
      "Your name is required to record this change.",
      400
    );
  }
  return actorName.trim();
}

export function validateAdvance(
  order: { stage: OrderStage },
  actorName: unknown
): { fromStage: OrderStage; toStage: OrderStage; actorName: string } {
  const actor = requireActorName(actorName);

  if (order.stage === "ON_HOLD") {
    throw new OrderRuleError(
      "Cannot advance an order that is on hold. Take it off hold first.",
      409
    );
  }

  if (order.stage === "DELIVERED") {
    throw new OrderRuleError("Order is already delivered.", 409);
  }

  const nextStage = getNextStage(order.stage);
  if (!nextStage) {
    throw new OrderRuleError(
      `No valid next stage from ${order.stage}.`,
      409
    );
  }

  return {
    fromStage: order.stage,
    toStage: nextStage,
    actorName: actor,
  };
}

export function validateHold(
  order: { stage: OrderStage },
  reason: unknown,
  actorName: unknown
): {
  fromStage: OrderStage;
  toStage: OrderStage;
  heldFrom: OrderStage;
  reason: string;
  actorName: string;
} {
  const actor = requireActorName(actorName);

  if (typeof reason !== "string" || reason.trim().length === 0) {
    throw new OrderRuleError(
      "A reason is required to put an order on hold.",
      400
    );
  }

  if (order.stage === "DELIVERED") {
    throw new OrderRuleError(
      "Delivered orders cannot be put on hold.",
      409
    );
  }

  if (order.stage === "ON_HOLD") {
    throw new OrderRuleError("Order is already on hold.", 409);
  }

  return {
    fromStage: order.stage,
    toStage: "ON_HOLD",
    heldFrom: order.stage,
    reason: reason.trim(),
    actorName: actor,
  };
}

export function validateRelease(
  order: { stage: OrderStage; heldFrom: OrderStage | null },
  actorName: unknown
): { fromStage: OrderStage; toStage: OrderStage; actorName: string } {
  const actor = requireActorName(actorName);

  if (order.stage !== "ON_HOLD") {
    throw new OrderRuleError("Order is not currently on hold.", 409);
  }

  if (
    !order.heldFrom ||
    order.heldFrom === "ON_HOLD" ||
    order.heldFrom === "DELIVERED"
  ) {
    throw new OrderRuleError(
      "Order has no valid stage to return to from hold.",
      409
    );
  }

  return {
    fromStage: "ON_HOLD",
    toStage: order.heldFrom,
    actorName: actor,
  };
}
