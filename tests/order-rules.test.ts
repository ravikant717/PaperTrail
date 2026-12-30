import test from "node:test";
import assert from "node:assert/strict";
import {
  getNextStage,
  OrderRuleError,
  validateAdvance,
  validateHold,
  validateRelease,
} from "../lib/order-rules";

test("sequential stage progression follows the 5 defined stages", () => {
  assert.equal(getNextStage("RECEIVED"), "DOCS_CHECKED");
  assert.equal(getNextStage("DOCS_CHECKED"), "SUBMITTED");
  assert.equal(getNextStage("SUBMITTED"), "ISSUED");
  assert.equal(getNextStage("ISSUED"), "DELIVERED");
  assert.equal(getNextStage("DELIVERED"), null);
  assert.equal(getNextStage("ON_HOLD"), null);
});

test("validateAdvance rejects ON_HOLD and DELIVERED orders", () => {
  assert.throws(
    () => validateAdvance({ stage: "ON_HOLD" }, "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );
  assert.throws(
    () => validateAdvance({ stage: "DELIVERED" }, "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );
});

test("validateAdvance requires a non-empty actorName", () => {
  assert.throws(
    () => validateAdvance({ stage: "RECEIVED" }, "   "),
    (err: unknown) => err instanceof OrderRuleError && err.status === 400
  );
  const res = validateAdvance({ stage: "RECEIVED" }, " Priya ");
  assert.equal(res.fromStage, "RECEIVED");
  assert.equal(res.toStage, "DOCS_CHECKED");
  assert.equal(res.actorName, "Priya");
});

test("validateHold requires a non-empty reason and rejects DELIVERED or ON_HOLD", () => {
  assert.throws(
    () => validateHold({ stage: "SUBMITTED" }, "   ", "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 400
  );
  assert.throws(
    () => validateHold({ stage: "DELIVERED" }, "Lost mail", "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );
  assert.throws(
    () => validateHold({ stage: "ON_HOLD" }, "Already held", "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );

  const res = validateHold(
    { stage: "DOCS_CHECKED" },
    "  Missing stamp  ",
    "Ops Lead"
  );
  assert.equal(res.heldFrom, "DOCS_CHECKED");
  assert.equal(res.toStage, "ON_HOLD");
  assert.equal(res.reason, "Missing stamp");
});

test("validateRelease restores heldFrom and rejects invalid states", () => {
  assert.throws(
    () => validateRelease({ stage: "RECEIVED", heldFrom: null }, "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );
  assert.throws(
    () => validateRelease({ stage: "ON_HOLD", heldFrom: null }, "Ops Lead"),
    (err: unknown) => err instanceof OrderRuleError && err.status === 409
  );

  const res = validateRelease(
    { stage: "ON_HOLD", heldFrom: "DOCS_CHECKED" },
    "Ops Lead"
  );
  assert.equal(res.fromStage, "ON_HOLD");
  assert.equal(res.toStage, "DOCS_CHECKED");
});
