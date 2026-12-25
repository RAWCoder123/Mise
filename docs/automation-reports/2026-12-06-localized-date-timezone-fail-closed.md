# Localized date timezone fail-closed (2026-12-06)

Ready re-cut of draft **#999** onto current `origin/main`.

## Defect

`formatLocalizedDate` caught Intl failures, stripped the rejected `timeZone`,
and reformatted in the host zone. Unicode-padded or invalid restaurant IANA
names could therefore invent the wrong calendar day near timezone boundaries.

Em-space / NBSP padding stays truthy as a string but fails Intl, so the
strip-and-retry path invents a runtime-local label instead of failing closed.

Sibling due-time calendar (#998 / #1581), home greeting (#997 / #1580),
today-tasks (#996 / #1579), operating plan (#995 / #1578), daily phase briefs
(#994 / #1577), and daily closeout (#993 / #1576) own related fail-closed
patterns for their callers only.

## Inventing proof

At `2026-07-20T01:00:00.000Z` on a UTC host:

- valid `America/New_York` → **Jul 19**
- padded `\u2003America/New_York\u2003` previously stripped TZ and invented
  **Jul 20**; now **—**
- invalid `Not/A_Real_Zone` previously invented **Jul 20**; now **—**

## Change

- Invalid / padded timezones now fail closed to `—` instead of stripping
  `timeZone` and inventing a runtime-local date label
- Do **not** Unicode-trim into a clean IANA identity; Intl validates the raw
  value
- Leave open currency USD inventing (#1000) and remaining timezone tips alone
- Leave due-time calendar keys (#998 / #1581), home greeting (#997 / #1580),
  today-tasks (#996 / #1579), operating-plan (#995 / #1578), daily-phase-brief
  (#994 / #1577), and daily-closeout (#993 / #1576) alone
- Leave global `hourInTimeZone` last-resort UTC defense alone

## Verification

- Focused localized-date timezone proof assert call sites from source: **4**
  (`formatLocalizedDate` valid NY / padded / invalid / not-a-date)
- Focused `tests/localization.test.ts`: 5/5 pass
- `npm run typecheck` pass
- `npm run security:static` / `security:backend` pass
- `npm run design:static` pass
- `npm test`: 683 total / 676 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles)

## Ownership

Owns `formatLocalizedDate` invalid-TZ strip inventing only. Does **not** own
due-time calendar (#998 / #1581), home greeting (#997 / #1580), today-tasks
(#996 / #1579), operating-plan (#995 / #1578), daily-phase-brief (#994 /
#1577), daily-closeout (#993 / #1576), or currency USD inventing (#1000).

Close draft **#999** when this merges.
