import test from "node:test";
import assert from "node:assert/strict";
import { parseIsoDate } from "../lib/dates";
import { pickTopOrders } from "../lib/prioritise";
import type { OrderDTO } from "../lib/orders-service";

const TODAY = parseIsoDate("2027-01-11");

function makeOrder(overrides: Partial<OrderDTO>): OrderDTO {
  return {
    id: overrides.reference ?? "id-1",
    reference: "PT-9001",
    customerName: "Test User",
    email: "test@example.com",
    service: "POLICE_CERT",
    receivedOnIso: "2027-01-04",
    receivedOnFormatted: "Mon, 4 Jan 2027",
    stage: "RECEIVED",
    stageSinceIso: "2027-01-04",
    stageSinceFormatted: "Mon, 4 Jan 2027",
    neededByIso: null,
    neededByFormatted: null,
    heldFrom: null,
    holdReason: null,
    dueDateIso: "2027-01-18",
    dueDateFormatted: "Mon, 18 Jan 2027",
    workingDaysUntilDue: 5,
    isLate: false,
    isAtRisk: false,
    ...overrides,
  };
}

test("pickTopOrders excludes DELIVERED orders and caps at limit", () => {
  const orders = [
    makeOrder({ reference: "PT-1", stage: "DELIVERED", isLate: false }),
    makeOrder({ reference: "PT-2", stage: "RECEIVED", workingDaysUntilDue: 1 }),
    makeOrder({ reference: "PT-3", stage: "SUBMITTED", workingDaysUntilDue: -2, isLate: true }),
  ];

  const top = pickTopOrders(orders, 10, TODAY);
  assert.equal(top.length, 2);
  assert.equal(top[0].order.reference, "PT-3");
  assert.equal(top[1].order.reference, "PT-2");
});

test("pickTopOrders ranks late > due today > due soon > neededBy", () => {
  const orders = [
    makeOrder({
      reference: "PT-NEEDED",
      workingDaysUntilDue: 7,
      neededByIso: "2027-01-14",
    }),
    makeOrder({
      reference: "PT-DUE-TODAY",
      stage: "ISSUED",
      workingDaysUntilDue: 0,
      isAtRisk: true,
    }),
    makeOrder({
      reference: "PT-LATE",
      workingDaysUntilDue: -2,
      isLate: true,
    }),
    makeOrder({
      reference: "PT-DUE-1",
      workingDaysUntilDue: 1,
      isAtRisk: true,
    }),
  ];

  const top = pickTopOrders(orders, 10, TODAY);
  assert.deepEqual(
    top.map((t) => t.order.reference),
    ["PT-LATE", "PT-DUE-TODAY", "PT-DUE-1", "PT-NEEDED"]
  );
  assert.equal(top[1].reason, "Due today (issued, pending delivery)");
});

test("pickTopOrders deprioritizes ON_HOLD vs equally urgent active order", () => {
  const orders = [
    makeOrder({
      reference: "PT-HELD",
      stage: "ON_HOLD",
      heldFrom: "DOCS_CHECKED",
      workingDaysUntilDue: 1,
      isAtRisk: true,
    }),
    makeOrder({
      reference: "PT-ACTIVE",
      stage: "DOCS_CHECKED",
      workingDaysUntilDue: 1,
      isAtRisk: true,
    }),
  ];

  const top = pickTopOrders(orders, 10, TODAY);
  assert.equal(top[0].order.reference, "PT-ACTIVE");
  assert.equal(top[1].order.reference, "PT-HELD");
});
