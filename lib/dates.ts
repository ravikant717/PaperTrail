import { APP_TODAY_ISO, SERVICE_TARGET_DAYS } from "./config";
import type { OrderStage, ServiceType } from "./generated/prisma/client";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseIsoDate(iso: string): Date {
  const trimmed = iso.trim();
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return date;
}

export function getAppToday(): Date {
  return parseIsoDate(APP_TODAY_ISO);
}

/**
 * Returns a Date anchored to APP_TODAY_ISO's calendar date with the current
 * wall-clock time-of-day, so audit events align with the simulated "today"
 * while preserving exact chronological ordering.
 */
export function getAppNow(): Date {
  const [year, month, day] = APP_TODAY_ISO.split("-").map(Number);
  const now = new Date();
  return new Date(
    year,
    month - 1,
    day,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  );
}

export function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Adds `workingDays` (Monday-Friday, ignoring public holidays) to `startDate`.
 * Day 1 is the first working day strictly after `startDate`.
 */
export function addWorkingDays(startDate: Date, workingDays: number): Date {
  const cursor = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate()
    )
  );
  let remaining = workingDays;

  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!isWeekend(cursor)) {
      remaining -= 1;
    }
  }

  return cursor;
}

/**
 * Returns the signed number of working days from `from` to `to`.
 * 0 if same date; positive if `to > from`; negative if `to < from`.
 */
export function workingDaysBetween(from: Date, to: Date): number {
  const start = Date.UTC(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate()
  );
  const end = Date.UTC(
    to.getUTCFullYear(),
    to.getUTCMonth(),
    to.getUTCDate()
  );

  if (start === end) return 0;

  const step = end > start ? 1 : -1;
  const cursor = new Date(start);
  let count = 0;

  while (cursor.getTime() !== end) {
    cursor.setUTCDate(cursor.getUTCDate() + step);
    if (!isWeekend(cursor)) {
      count += step;
    }
  }

  return count;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatDisplayDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function calendarDaysBetween(from: Date, to: Date): number {
  const start = Date.UTC(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate()
  );
  const end = Date.UTC(
    to.getUTCFullYear(),
    to.getUTCMonth(),
    to.getUTCDate()
  );
  return Math.round((end - start) / MS_PER_DAY);
}

export interface OrderTiming {
  dueDateIso: string;
  dueDateFormatted: string;
  workingDaysUntilDue: number;
  isLate: boolean;
  isAtRisk: boolean;
}

export function computeOrderTiming(
  service: ServiceType,
  receivedOn: Date,
  stage: OrderStage,
  today: Date = getAppToday()
): OrderTiming {
  const targetDays = SERVICE_TARGET_DAYS[service];
  const dueDate = addWorkingDays(receivedOn, targetDays);
  const workingDaysUntilDue = workingDaysBetween(today, dueDate);

  const isDelivered = stage === "DELIVERED";
  const isLate = !isDelivered && dueDate.getTime() < today.getTime();
  const isAtRisk =
    !isDelivered &&
    !isLate &&
    workingDaysUntilDue >= 0 &&
    workingDaysUntilDue <= 2;

  return {
    dueDateIso: toIsoDate(dueDate),
    dueDateFormatted: formatDisplayDate(dueDate),
    workingDaysUntilDue,
    isLate,
    isAtRisk,
  };
}
