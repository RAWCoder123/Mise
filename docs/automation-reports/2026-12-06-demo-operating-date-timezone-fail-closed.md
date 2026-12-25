# Demo operating-date timezone fail-closed (2026-12-06)

Ready re-cut of draft **#1008** onto current `origin/main`.

## Defect

`demoTimeZone` (used by `demoOperatingDate` and `demoCountEvidence`) defaulted a
missing restaurant timezone to `DEMO_RESTAURANT_TIME_ZONE` (`America/New_York`)
and passed empty / invalid / Unicode-padded IANA names into
`toDateKeyInTimeZone`, which catches Intl failure and invents a UTC calendar day
for demo recommendation rebuild and insight rebuild.

## Inventing proof

At `2026-10-31T22:30:00.000Z`, with a POS sale dated `2026-11-01`:

- valid `Asia/Tokyo` → operating date `2026-11-01` → sales insight includes the sale
- missing restaurant via `?? DEMO_RESTAURANT_TIME_ZONE` → `2026-10-31` → sale excluded
- empty / padded `\u2003Asia/Tokyo\u2003` / invalid via UTC inventing → `2026-10-31` →
  sale excluded; now throws

## Change

- `requireRestaurantTimeZoneForDemoOperatingDate` validates the raw IANA value
  before dating demo operating-date and count-evidence windows
- Do not Unicode-trim into a clean IANA identity
- Do not default omitted/missing zones to `DEMO_RESTAURANT_TIME_ZONE` or `"UTC"`
- Focused inventing proofs in `tests/demoOperatingDateTimezone.test.ts`

## Ownership

Owns demo operating-date / count-evidence timezone fail-closed
(`demoTimeZone` → `demoOperatingDate` / `demoCountEvidence`) only. Does **not**
own demo draft upsert (#1004 / #1586), demo activity seed (#1007 / #1589), demo
waste recording (#1006 / #1588), demo sales date (#1005 / #1587), drafts
generation (#1003 / #1585), supplier-spend (#1002 / #1584), operating-date util
(#1001 / #1575), currency (#1000 / #1583), localized date (#999 / #1582),
due-time (#998 / #1581), home greeting (#997 / #1580), today-tasks (#996 /
#1579), operating-plan (#995 / #1578), daily-phase-brief (#994 / #1577),
daily-closeout (#993 / #1576), demo dataset rebuild (#1009), other
`demoRepository` timezone defaults, supplier-draft `DEMO_RESTAURANT_TIME_ZONE`
fallback inside approveRecommendation, or global `hourInTimeZone` UTC fallback.
Close **#1008** when this merges.

## Verification

- focused demoOperatingDateTimezone inventing proof
- typecheck; security static/backend; design static; npm test
