import type { OrderStage, ServiceType } from "./generated/prisma/client";

/**
 * Single source of truth for "today" in the app.
 * Defaults to Monday, 11 January 2027 per the task brief.
 */
export const APP_TODAY_ISO =
  process.env.NEXT_PUBLIC_APP_TODAY ?? process.env.APP_TODAY ?? "2027-01-11";

export const SERVICE_TARGET_DAYS: Record<ServiceType, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

export const SERVICE_LABELS: Record<ServiceType, string> = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};

export const STAGE_SEQUENCE: OrderStage[] = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
];

export const STAGE_LABELS: Record<OrderStage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Docs checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};
