import { formatDisplayDate, getAppToday, parseIsoDate, workingDaysBetween } from "./dates";
import type { OrderDTO } from "./orders-service";

export type PriorityTone = "danger" | "warning" | "info" | "neutral";

export interface PrioritisedOrder {
  rank: number;
  order: OrderDTO;
  score: number;
  reason: string;
  tone: PriorityTone;
}

/**
 * Picks the top N open orders for the 9 AM operations queue.
 *
 * Scoring prioritizes:
 * 1. Overdue orders (more working days late = higher)
 * 2. Orders due today or within the next 2 working days (At Risk)
 * 3. Urgent customer `neededBy` deadlines
 * 4. Quick wins (`ISSUED` orders needing only final delivery)
 * 5. Active orders over `ON_HOLD` orders when urgency is equal
 */
export function pickTopOrders(
  orders: OrderDTO[],
  limit = 10,
  today: Date = getAppToday()
): PrioritisedOrder[] {
  const openOrders = orders.filter((o) => o.stage !== "DELIVERED");

  const scored = openOrders.map((order) => {
    let score = 0;
    let reason = "";
    let tone: PriorityTone = "neutral";

    const wdUntilDue = order.workingDaysUntilDue;

    // 1. SLA urgency
    if (wdUntilDue < 0) {
      const daysLate = Math.abs(wdUntilDue);
      score += 1000 + daysLate * 100;
      reason = `Late by ${daysLate} working ${daysLate === 1 ? "day" : "days"}`;
      tone = "danger";
    } else if (wdUntilDue === 0) {
      score += 800;
      reason =
        order.stage === "ISSUED"
          ? "Due today (issued, pending delivery)"
          : "Due today";
      tone = "warning";
    } else if (wdUntilDue <= 2) {
      score += 750 - wdUntilDue * 100; // +1 wd => 650, +2 wd => 550
      reason = `Due in ${wdUntilDue} working ${wdUntilDue === 1 ? "day" : "days"}`;
      tone = "warning";
    } else {
      score += Math.max(0, 300 - wdUntilDue * 30);
    }

    // 2. Customer `neededBy` deadline urgency
    if (order.neededByIso) {
      const neededDate = parseIsoDate(order.neededByIso);
      const wdUntilNeeded = workingDaysBetween(today, neededDate);
      if (wdUntilNeeded <= 0) {
        score += 250;
        if (!reason) {
          reason = `Customer needed by ${formatDisplayDate(neededDate)}`;
          tone = "danger";
        }
      } else if (wdUntilNeeded <= 3) {
        score += 180 - wdUntilNeeded * 30;
        if (!reason) {
          reason = `Needed by customer on ${formatDisplayDate(neededDate)}`;
          tone = "info";
        }
      }
    }

    // 3. Quick win: already ISSUED, just needs delivery
    if (order.stage === "ISSUED") {
      score += 60;
    }

    // 4. Actionability: ON_HOLD orders often wait on external/customer input
    if (order.stage === "ON_HOLD") {
      score -= 120;
    }

    // 5. Fallback reason if still empty
    if (!reason) {
      reason = `Due in ${wdUntilDue} working days`;
      tone = "neutral";
    }

    return { order, score, reason, tone };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Tie-breaker 1: longest sitting in current stage
    if (a.order.stageSinceIso !== b.order.stageSinceIso) {
      return a.order.stageSinceIso.localeCompare(b.order.stageSinceIso);
    }
    // Tie-breaker 2: earlier receipt
    if (a.order.receivedOnIso !== b.order.receivedOnIso) {
      return a.order.receivedOnIso.localeCompare(b.order.receivedOnIso);
    }
    return a.order.reference.localeCompare(b.order.reference);
  });

  return scored.slice(0, limit).map((item, idx) => ({
    rank: idx + 1,
    ...item,
  }));
}
