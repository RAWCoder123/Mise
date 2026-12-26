# Soft-seq ready: Demo sales date timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1587** (Fail closed demo sales date refresh on invalid
restaurant timezones; draft tip **#1005**) onto tip **#1751**
(`cursor/mise-demo-draft-upsert-timezone-fail-closed-soft-seq-ready`).

## Defect

`refreshLocalDemoSalesDate` defaulted a missing restaurant timezone to `"UTC"`
and passed empty / invalid / Unicode-padded IANA names into
`toDateKeyInTimeZone`, which catches Intl failure and invents a UTC calendar
day for rolling demo POS `sale_date` stamps.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → rolling sale date `2026-11-01`
- missing / empty / padded `\u2003Asia/Tokyo\u2003` / invalid via UTC inventing →
  sale date `2026-10-31`

## Recon

- Cherry-picked alone-OK commit `56493b4b` onto tip #1751 `@ 2f9d463a`.
- Auto-merged cleanly in `services/repositories/demoRepository.ts`. No
  migrations.
- Adds `requireRestaurantTimeZoneForDemoSalesDate` in
  `services/repositories/demoRepository.ts` before rolling demo POS sale dates.
  Emptiness uses `.trim()` only as a Boolean gate; Intl validates the raw IANA
  value so Unicode padding cannot invent a usable restaurant timezone. Does not
  default omitted zones to `"UTC"`.
- Assertion call sites derived from source in the focused inventing proof:
  **11** (2 ok + 3 equal + 1 deepEqual + 5 rejects); focused suite: **1** test.

## Supersedes

- Alone-OK **#1587** (`cursor/mise-demo-sales-date-timezone-fail-closed-ready`)
- Draft tip **#1005** (`cursor/mise-demo-sales-date-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoSalesDateTimezone.test.ts` — **1/1** pass; inventing proof
  assert sites from source: **11**
- `npm test` — 970 total / 970 pass / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1751** → **this PR**. Close #1587/#1005 when this merges; do
not also merge those. Prefer this over merging #1587 alone onto main while the
timezone soft-seq tip stack remains open. Next alone-OK soft-seq scout: demo
waste recording timezone (#1588 / #1006) or the next ready timezone cut not
already on this tip.
