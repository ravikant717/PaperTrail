import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SERVICE_LABELS, STAGE_SEQUENCE } from "@/lib/config";
import { computeOrderTiming, formatDisplayDate } from "@/lib/dates";
import type { OrderStage } from "@/lib/generated/prisma/client";

const STAGE_MESSAGES: Record<OrderStage, string> = {
  RECEIVED:
    "We have received your order and will begin checking your documents shortly.",
  DOCS_CHECKED:
    "Your documents have been checked and your application is being prepared for submission.",
  SUBMITTED:
    "Your application has been submitted to the authority. We'll update you once the document is issued.",
  ISSUED:
    "Your document has been issued and is being prepared for delivery.",
  DELIVERED:
    "Your document has been delivered. Thank you for using PaperTrail!",
  ON_HOLD:
    "Your order is temporarily on hold while we resolve an issue with your application. Please check your email or contact our team if you haven't heard from us.",
};

export async function GET(request: NextRequest) {
  try {
    const rawRef = request.nextUrl.searchParams.get("reference") ?? "";
    const rawEmail = request.nextUrl.searchParams.get("email") ?? "";

    const reference = rawRef.trim().toUpperCase();
    const email = rawEmail.trim().toLowerCase();

    if (!reference || !email) {
      return NextResponse.json(
        { error: "Please enter both your order reference and email address." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        reference,
        email,
      },
      select: {
        reference: true,
        service: true,
        stage: true,
        heldFrom: true,
        receivedOn: true,
        stageSince: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          error:
            "We couldn't find an order matching that reference and email. Please double-check both and try again.",
        },
        { status: 404 }
      );
    }

    const timing = computeOrderTiming(
      order.service,
      order.receivedOn,
      order.stage
    );

    const effectiveStage =
      order.stage === "ON_HOLD" && order.heldFrom
        ? order.heldFrom
        : order.stage;
    const currentStepIndex = STAGE_SEQUENCE.indexOf(effectiveStage);

    // Return only customer-safe fields: no internal SLA flags (isLate/isAtRisk),
    // no staff actor names, no audit history, and no internal hold notes.
    return NextResponse.json({
      order: {
        reference: order.reference,
        serviceLabel: SERVICE_LABELS[order.service],
        stage: order.stage,
        isOnHold: order.stage === "ON_HOLD",
        isDelivered: order.stage === "DELIVERED",
        currentStepIndex: currentStepIndex === -1 ? 0 : currentStepIndex,
        estimatedByFormatted:
          order.stage === "DELIVERED"
            ? formatDisplayDate(order.stageSince)
            : order.stage === "ON_HOLD"
            ? "Paused while on hold"
            : timing.dueDateFormatted,
        receivedOnFormatted: formatDisplayDate(order.receivedOn),
        stageSinceFormatted: formatDisplayDate(order.stageSince),
        message: STAGE_MESSAGES[order.stage],
      },
    });
  } catch (error) {
    console.error("Failed to track order:", error);
    return NextResponse.json(
      { error: "Unable to look up your order right now. Please try again." },
      { status: 500 }
    );
  }
}
