import { NextResponse } from "next/server";
import {
  handleMutationError,
  holdOrder,
  parseJsonBody,
} from "@/lib/order-mutations";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const order = await holdOrder(id, body.reason, body.actorName);
    return NextResponse.json({ order });
  } catch (error) {
    return handleMutationError(error);
  }
}
