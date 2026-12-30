import test from "node:test";
import assert from "node:assert/strict";
import {
  addWorkingDays,
  computeOrderTiming,
  parseIsoDate,
  toIsoDate,
  workingDaysBetween,
} from "../lib/dates";

const TODAY = parseIsoDate("2027-01-11"); // Monday

test("weekend receipt (PT-1006): Saturday receipt starts Day 1 on Monday", () => {
  const receivedSat = parseIsoDate("2027-01-02");
  const due = addWorkingDays(receivedSat, 10);
  // Day 1 = Mon Jan 4 -> Day 5 = Fri Jan 8 -> Day 10 = Fri Jan 15
  assert.equal(toIsoDate(due), "2027-01-15");
});

test("working days skip weekends for FINGERPRINT (3 days)", () => {
  const receivedThu = parseIsoDate("2027-01-07");
  // Fri Jan 8 (1), Mon Jan 11 (2), Tue Jan 12 (3)
  const due = addWorkingDays(receivedThu, 3);
  assert.equal(toIsoDate(due), "2027-01-12");
});

test("workingDaysBetween counts signed Mon-Fri days", () => {
  assert.equal(workingDaysBetween(TODAY, parseIsoDate("2027-01-11")), 0);
  assert.equal(workingDaysBetween(TODAY, parseIsoDate("2027-01-13")), 2);
  assert.equal(workingDaysBetween(TODAY, parseIsoDate("2027-01-08")), -1);
});

test("late order: due date passed and not DELIVERED", () => {
  // PT-1001: POLICE_CERT received Thu 2026-12-24 -> 10 working days = Thu 2027-01-07
  const timing = computeOrderTiming(
    "POLICE_CERT",
    parseIsoDate("2026-12-24"),
    "SUBMITTED",
    TODAY
  );
  assert.equal(timing.dueDateIso, "2027-01-07");
  assert.equal(timing.isLate, true);
  assert.equal(timing.isAtRisk, false);
});

test("delivered order past due date is neither late nor at risk", () => {
  const timing = computeOrderTiming(
    "APOSTILLE",
    parseIsoDate("2026-12-21"),
    "DELIVERED",
    TODAY
  );
  assert.equal(timing.isLate, false);
  assert.equal(timing.isAtRisk, false);
});

test("at risk boundaries: due today (0), +1, and +2 working days", () => {
  // Due today (Mon Jan 11): APOSTILLE received Thu Dec 31 -> 7 wd = Mon Jan 11
  const dueToday = computeOrderTiming(
    "APOSTILLE",
    parseIsoDate("2026-12-31"),
    "ISSUED",
    TODAY
  );
  assert.equal(dueToday.dueDateIso, "2027-01-11");
  assert.equal(dueToday.isLate, false);
  assert.equal(dueToday.isAtRisk, true);

  // Due +2 working days (Wed Jan 13): FINGERPRINT received Fri Jan 8 -> Mon(1), Tue(2), Wed(3)
  const duePlusTwo = computeOrderTiming(
    "FINGERPRINT",
    parseIsoDate("2027-01-08"),
    "RECEIVED",
    TODAY
  );
  assert.equal(duePlusTwo.dueDateIso, "2027-01-13");
  assert.equal(duePlusTwo.isLate, false);
  assert.equal(duePlusTwo.isAtRisk, true);
});

test("on track: due +3 working days (Thu Jan 14) is not at risk", () => {
  // APOSTILLE received Mon Jan 4 -> 7 wd = Wed Jan 13; Tue Jan 5 -> Thu Jan 14
  const timing = computeOrderTiming(
    "APOSTILLE",
    parseIsoDate("2027-01-05"),
    "RECEIVED",
    TODAY
  );
  assert.equal(timing.dueDateIso, "2027-01-14");
  assert.equal(timing.isLate, false);
  assert.equal(timing.isAtRisk, false);
});
