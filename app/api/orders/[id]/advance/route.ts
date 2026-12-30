import { NextResponse } from "next/server";
import {
  advanceOrder,
  handleMutationError,
  parseJsonBody,
} from "@/lib/order-mutations";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const order = await advanceOrder(id, body.actorName);
    return NextResponse.json({ order });
  } catch (error) {
    return handleMutationError(error);
  }
}
