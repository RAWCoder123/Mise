# Demo sales date timezone fail-closed (2026-12-06)

Ready re-cut of draft **#1005** onto current `origin/main`.

## Defect

`refreshLocalDemoSalesDate` defaulted a missing restaurant timezone to `"UTC"`
and passed empty / invalid / Unicode-padded IANA names into
`toDateKeyInTimeZone`, which catches Intl failure and invents a UTC calendar
day for rolling demo POS `sale_date` stamps.

## Inventing proof

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → rolling sale date `2026-11-01`
- missing / empty / padded `\u2003Asia/Tokyo\u2003` / invalid via UTC inventing →
  rolling sale date `2026-10-31`; now throws

## Change

- `requireRestaurantTimeZoneForDemoSalesDate` validates the raw IANA value
  before stamping rolling demo POS sales dates
- Do not Unicode-trim into a clean IANA identity
- Do not default omitted zones to `"UTC"`
- Focused inventing proofs in `tests/demoSalesDateTimezone.test.ts`

## Ownership

Owns **demo sales date refresh** timezone fail-closed only. Does **not** own
demo draft upsert timezone (#1004 / #1586), supplier draft generation timezone
(#1003 / #1585), supplier-spend timezone (#1002 / #1584), operating-date util
(#1001 / #1575), currency (#1000 / #1583), localized date (#999 / #1582),
due-time (#998 / #1581), home greeting (#997 / #1580), today-tasks (#996 /
#1579), operating-plan (#995 / #1578), daily-phase-brief (#994 / #1577),
daily-closeout (#993 / #1576), demo waste recording (#1006), demo activity seed
(#1007), demo operating date (#1008), demo dataset rebuild (#1009), or global
`hourInTimeZone` UTC fallback.

## Verification

- focused demoSalesDateTimezone inventing proof
- typecheck; security static/backend; design static; npm test
