# PaperTrail

I built this order-tracking app for PaperTrail's operations team and customers using Next.js 16, TypeScript, Tailwind CSS v4, and Prisma 7 with PostgreSQL.

## How to run and test

After cloning, add your `DATABASE_URL` and `APP_TODAY="2027-01-11"` to `.env`, then run:

1. `pnpm install`
2. `pnpm exec prisma db push --config prisma7.config.ts && pnpm run db:seed`
3. `pnpm test && pnpm dev`

## Choices I made on unclear rules and untidy data

I wrote down the full list in [`ideas/assumptions.txt`](ideas/assumptions.txt), but the main calls I made were:

- **Single "today" date:** I put `APP_TODAY` in `.env` (with a fallback in `lib/config.ts`) and compute all due dates, late/at-risk flags, and new history timestamps from that one value instead of storing stale status flags in the database.
- **Messy email (`PT-1003`):** `Mei.Tanaka@Example.com ` had mixed casing and a trailing space, so I trim and lowercase emails both when seeding and when a customer looks up their order.
- **Saturday receipt (`PT-1006`):** Received on Saturday `2027-01-02`, so Day 1 starts on Monday `2027-01-04`.
- **Possible duplicate (`PT-1007` & `PT-1008`):** Both are for Priya Nair on the same day, but they have separate references, so I kept both in the database instead of silently dropping one.
- **Hold without a reason (`PT-1009`):** Imported as `ON_HOLD` with `holdReason: null`. I allowed `null` in the schema for imported data, while the API rejects any new hold that doesn't include a reason.
- **Customer privacy on `/track`:** Customers only see their reference, service name, 5-step progress, estimated completion date, and a plain-English status message. Internal `Late`/`At Risk` labels, staff names, audit logs, and raw internal hold notes stay hidden.

## Part 2: Picking 10 orders at 9 AM

On the **Prioritisation** page (`/prioritisation`), `pickTopOrders` scores every open order and returns the top 10 with a short reason badge. Late orders sit at the top (ordered by how many working days overdue they are), followed by orders due today or within the next 2 working days, then orders with an urgent customer `neededBy` date. I also gave `ISSUED` orders a small boost since they only need final delivery to clear the queue, and pushed `ON_HOLD` orders down slightly compared to equally urgent active orders so the team doesn't spend morning time on blocked items unless they're already late and need chasing.

One case where this picks badly is an order sitting in `SUBMITTED` waiting on an external authority like a police force—PaperTrail staff can't speed that up, yet its lateness score could push it ahead of a `RECEIVED` order they could actually move forward today.

Before building more, I'd ask the operations lead which stages are purely internal versus waiting on third parties, and whether `ON_HOLD` orders belong in a separate follow-up list instead of the main 9 AM queue.

## Tool that was new to me

Prisma 7 was new to me—specifically the `prisma.config` setup and using the `@prisma/adapter-pg` driver adapter instead of the older built-in connection string flow. I learned it from the Prisma 7 docs and CLI prompts. One thing that tripped me up was `prisma migrate dev` failing with `P1001` against `db.prisma.io:5432` (shadow database / engine connection), whereas `prisma db push --config prisma7.config.ts` and `pg.Pool` worked right away.

## How I used AI

I used an AI coding assistant to scaffold the Next.js routes, Prisma schema, UI components, and unit tests, and then reviewed and ran the checks myself. One thing it got wrong was using `export const dynamic = "force-dynamic"` in `app/page.tsx` when `cacheComponents: true` was enabled in `next.config.ts` (which broke the route until switched to `<Suspense>` + `connection()`), and it also initially wrote two date assertions in `tests/dates.test.ts` off by one working day before `pnpm test` caught them.

## What's unfinished, what I'd do next, and time spent

- **Unfinished / next:** I didn't add an "Add Order" form in the UI or API integration tests against a dedicated test database (the 15 automated tests cover the pure date math, transition rules, and prioritisation logic). Next, I'd add a subtle duplicate-order warning on `PT-1007`/`PT-1008` and end-to-end API tests.
- **Time spent:** Roughly 2-3 hours total across design, setup, core features, Part 2, and testing.
