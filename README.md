# PaperTrail - Document Order Tracker

Order-tracking app for PaperTrail's operations team and customers. Built with Next.js 16, TypeScript, Tailwind CSS v4, and Prisma 7 on PostgreSQL.

## Screenshots

| Operations Orders | Order Drawer & History |
|:---:|:---:|
| ![Orders](public/screenshots/orders.png) | ![Order Drawer](public/screenshots/order-drawer.png) |

| 9 AM Top 10 Prioritisation | Customer Status Page |
|:---:|:---:|
| ![Prioritisation](public/screenshots/prioritisation.png) | ![Customer Track](public/screenshots/track.png) |

---

## How to run it (3 commands)

After cloning, add `DATABASE_URL` and `APP_TODAY="2027-01-11"` to `.env`, then run:

1. `pnpm install`
2. `pnpm exec prisma db push --config prisma7.config.ts && pnpm run db:seed`
3. `pnpm test && pnpm dev`

Open [http://localhost:3000](http://localhost:3000) for the operations dashboard (`/prioritisation` for the 9 AM Top 10 queue, `/track` for the customer status page).

---

## What I found in the data (and the calls I made)

I went through all 12 records in `data/orders.json` before writing the schema. A few things weren't clean:

- **`PT-1003` had a messy email (`"Mei.Tanaka@Example.com "`).** Mixed case plus a trailing space. If I stored it as-is, customer lookup would silently fail. I trim and lowercase emails in `prisma/seed.ts` and `/api/track`.
- **`PT-1006` arrived on a Saturday (`2027-01-02`).** Following the rule that Day 1 is the first working day after receipt, Day 1 starts on Monday `2027-01-04` (giving a due date of Fri `2027-01-15`).
- **`PT-1007` and `PT-1008` look like a duplicate.** Same customer (Priya Nair), same email, same `FINGERPRINT` service, same `receivedOn` (`2027-01-08`), and same `neededBy` (`2027-01-12`), under two references. I kept both in Postgres because `reference` is unique and a customer can legitimately submit two applications—dropping one silently felt riskier than showing both.
- **`PT-1009` starts `ON_HOLD` with `holdReason: null`.** The brief says a reason is required to put an order on hold. So I allowed `holdReason` to be nullable in the database for imported/legacy rows, while `/api/orders/[id]/hold` strictly rejects any new hold without a non-empty reason.
- **Stage naming:** `orders.json` uses `DOCS_CHECKED` for "Documents checked". I kept `DOCS_CHECKED` in the Prisma enum and mapped it to `"Docs checked"` (ops) and `"Documents checked"` (customer).
- **Holds don't pause the SLA clock.** `PT-1009` is on hold and past its due date, so it still shows as `Late`.
- **Single-source "today":** `APP_TODAY` lives in `.env` (fallback in `lib/config.ts`). I never store `isLate` or `isAtRisk` in the DB—every timing flag and new audit timestamp (`getAppNow()`) is derived from `APP_TODAY` on each request.
- **What customers shouldn't see on `/track`:** Customers see only their reference, friendly service name, 5-step progress, estimated completion date, and a plain-English summary. Internal `Late`/`At Risk` labels, staff names, `OrderEvent` history, and raw internal `holdReason` notes are stripped server-side.

Full notes are in [`ideas/assumptions.txt`](ideas/assumptions.txt).

---

## Part 2: "I start at 9 am with 40 open orders and time to work on 10. Which 10 should I pick?"

On `/prioritisation`, `pickTopOrders` scores every open (non-delivered) order and returns the top 10 with a reason badge. Overdue orders rank highest (scaled by working days late), followed by orders due today or within 2 working days, then orders with an urgent `neededBy` date. `ISSUED` orders get a small boost as quick wins needing only delivery, while `ON_HOLD` orders are penalized relative to equally urgent active orders so staff don't burn morning capacity on customer-blocked items—unless they're already late and need chasing.

One case where this picks badly: an order in `SUBMITTED` waiting on an external authority (like a police force) cannot be sped up by PaperTrail staff, yet a high lateness score could push it ahead of a `RECEIVED` order they could actually process today.

Before building more, I'd ask the operations lead which stages are purely internal versus waiting on third parties, and whether `ON_HOLD` orders belong in a separate follow-up pass rather than the main 9 AM queue.

---

## Tool that was new to me

**Prisma 7** was new to me—specifically `prisma7.config.ts` and passing `@prisma/adapter-pg` + `pg.Pool` to `PrismaClient` instead of the older built-in engine URL flow. I learned it from the Prisma 7 docs and CLI output.

One thing that confused me: `prisma migrate dev` kept failing with `P1001` against `db.prisma.io:5432` (likely the shadow database / engine connection), even though Node's `pg` driver connected fine. Switching to `prisma db push --config prisma7.config.ts` synced the schema immediately.

---

## How I used AI

I used an AI coding assistant to scaffold the Prisma schema, API routes, Next.js UI components, and unit tests, then checked the logic and ran the test suite myself.

Two concrete things it got wrong that I had to fix:
1. It added `export const dynamic = "force-dynamic"` to `app/page.tsx`, which broke Next.js 16 because `cacheComponents: true` is enabled in `next.config.ts`. We replaced it with a `<Suspense>` boundary + `await connection()`.
2. Two date assertions in `tests/dates.test.ts` were off by one working day until `pnpm test` caught them (e.g., `PT-1001` received Thu `2026-12-24` is due Thu `2027-01-07`, not `2027-01-08`).

---

## What's unfinished, what I'd do next, and time spent

- **Unfinished / next:** There's no "Add Order" form in the UI yet, and the 15 automated tests (`tests/dates.test.ts`, `tests/order-rules.test.ts`, `tests/prioritise.test.ts`) test pure domain logic rather than hitting a live test database. With more time, I'd add **pagination** for larger order volumes, **mobile responsiveness** polish (such as card-style order rows on small screens), **site-wide error handling** (error boundaries and retry states), and an **analytics** page (SLA breach rates by service and average stage dwell times), alongside API integration tests and a duplicate-order warning for `PT-1007`/`PT-1008`.
- **Time spent:** ~3 hours total (design, schema & DB setup, core ops + customer views, Part 2 ranking, tests, and cleanup).
