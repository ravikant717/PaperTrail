import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  OrderStage,
  PrismaClient,
  ServiceType,
} from "../lib/generated/prisma/client";

interface RawOrder {
  reference: string;
  customerName: string;
  email: string;
  service: string;
  receivedOn: string;
  stage: string;
  stageSince: string;
  neededBy: string | null;
  heldFrom: string | null;
  holdReason: string | null;
}

function parseUtcDate(value: string | null): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date value: ${value}`);
  }
  return date;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const filePath = path.resolve(process.cwd(), "data", "orders.json");
    const raw = fs.readFileSync(filePath, "utf-8");
    const records: RawOrder[] = JSON.parse(raw);

    let upserted = 0;

    for (const row of records) {
      const reference = row.reference.trim().toUpperCase();
      const customerName = row.customerName.trim();
      const email = row.email.trim().toLowerCase();
      const service = row.service.trim() as ServiceType;
      const stage = row.stage.trim() as OrderStage;
      const heldFrom = row.heldFrom
        ? (row.heldFrom.trim() as OrderStage)
        : null;
      const holdReason = row.holdReason ? row.holdReason.trim() : null;

      const receivedOn = parseUtcDate(row.receivedOn);
      const stageSince = parseUtcDate(row.stageSince);
      const neededBy = parseUtcDate(row.neededBy);

      if (!receivedOn || !stageSince) {
        throw new Error(`Missing required date for order ${reference}`);
      }

      const order = await prisma.order.upsert({
        where: { reference },
        update: {
          customerName,
          email,
          service,
          receivedOn,
          stage,
          stageSince,
          neededBy,
          heldFrom,
          holdReason,
        },
        create: {
          reference,
          customerName,
          email,
          service,
          receivedOn,
          stage,
          stageSince,
          neededBy,
          heldFrom,
          holdReason,
        },
      });

      const existingEvents = await prisma.orderEvent.count({
        where: { orderId: order.id },
      });

      if (existingEvents === 0) {
        await prisma.orderEvent.create({
          data: {
            orderId: order.id,
            action: "IMPORTED",
            fromStage: heldFrom,
            toStage: stage,
            reason: holdReason,
            actorName: "System Seed",
          },
        });
      }

      upserted += 1;
    }

    console.log(`Seeded ${upserted} orders from data/orders.json.`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
