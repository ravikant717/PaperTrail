import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      select: { id: true, reference: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const events = await prisma.orderEvent.findMany({
      where: { orderId: id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      events: events.map((e) => ({
        id: e.id,
        action: e.action,
        fromStage: e.fromStage,
        toStage: e.toStage,
        reason: e.reason,
        actorName: e.actorName,
        createdAt: e.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch order history:", error);
    return NextResponse.json(
      { error: "Failed to load order history" },
      { status: 500 }
    );
  }
}
