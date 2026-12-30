# Localized due-time calendar timezone fail-closed (2026-12-06)

Ready re-cut of draft **#998** onto current `origin/main`.

## Defect

`dateKeyInTimeZone` caught Intl failures and invented a UTC calendar day via
`date.toISOString().slice(0, 10)`. Unicode-padded or invalid restaurant IANA
names could therefore flip a Pacific-boundary **Tomorrow** due label into
**Today** when `formatLocalizedDueTime` compared restaurant calendar days.

Em-space / NBSP padding stays truthy as a string but fails Intl, so the UTC
fallback invents the wrong relative calendar label.

Sibling home greeting (#997 / #1580), today-tasks (#996 / #1579), operating
plan (#995 / #1578), daily phase briefs (#994 / #1577), and daily closeout
(#993 / #1576) own the same fail-closed pattern for their callers only.

## Inventing proof

At `2026-07-19T02:00:00.000Z` → due `2026-07-19T20:00:00.000Z`:

- valid `America/Los_Angeles` → **Tomorrow**
- padded `\u2003America/Los_Angeles\u2003` previously invented **Today** via
  UTC keys; now **—**

## Change

- Invalid / padded timezones now return `null` from `dateKeyInTimeZone`
  instead of inventing a UTC calendar day
- `formatLocalizedDueTime` fail-closes to `—` when a timezone was provided but
  cannot form a restaurant calendar day, so it does not invent Today /
  Tomorrow or a runtime-local date fallback
- Do **not** Unicode-trim into a clean IANA identity; Intl validates the raw
  value
- Leave global `hourInTimeZone` UTC defense and open timezone tips alone
- Leave `formatLocalizedDate` invalid-TZ strip path alone (#999)

## Verification

- Focused due-time timezone proof assert call sites from source: **4**
- Focused `tests/localization.test.ts`: 6/6 pass
- `npm run typecheck` pass
- `npm run security:static` / `security:backend` pass
- `npm run design:static` pass
- `npm test`: 684 total / 677 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles)

## Ownership

Owns localized due-time calendar timezone fail-closed only. Does **not** own
home greeting (#997 / #1580), today-tasks (#996 / #1579), operating-plan
(#995 / #1578), daily-phase-brief (#994 / #1577), daily-closeout
(#993 / #1576), or `formatLocalizedDate` invalid-TZ stripping (#999).

Close draft **#998** when this merges.
