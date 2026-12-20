# Soft-seq ready: Due-time calendar timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1581** (Fail closed localized due-time calendar labels
on invalid restaurant timezones) onto tip **#1745**
(`cursor/mise-home-greeting-timezone-fail-closed-soft-seq-ready`).

## Defect

`formatLocalizedDueTime` classified Today / Tomorrow via
`dateKeyInTimeZone` on the raw restaurant timezone. Em-space / NBSP padding
stayed truthy through callers that passed the string through, then Intl
failed and `dateKeyInTimeZone` fell back to a UTC calendar day — which
invents **Today** instead of **Tomorrow** near the Pacific day boundary.

Sibling Home greeting (#1745 / #1580), operating-plan (#1744 / #1578),
daily-closeout (#1742 / #1576), daily phase briefs (#1743 / #1577), Today
tasks (#1741 / #1579), and operating dates (#1740 / #1575) own the same
pattern for their callers and do not cover this due-time calendar path.
`formatLocalizedDate` invalid-TZ stripping remains owned by #1582 / #999.

## Inventing proof

At `2026-07-19T02:00:00.000Z` → due `2026-07-19T20:00:00.000Z`:

- valid `America/Los_Angeles` → **Tomorrow**
- Unicode-padded / invalid → UTC calendar day invents **Today**

## Recon

- Cherry-picked alone-OK commit `27f6790e` onto tip #1745 `@ 43124a0c`.
- Tip still returned `date.toISOString().slice(0, 10)` on Intl failure inside
  `dateKeyInTimeZone`; sibling timezone fail-closed helpers do not cover
  due-time Today/Tomorrow labels.
- Clean apply: `i18n/formatters.ts`, `tests/localization.test.ts`, and the
  alone inventing report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **4** (whole localization suite assert sites: **37**; tests: **6**).

## Supersedes

- Alone-OK **#1581** (`cursor/mise-due-time-timezone-fail-closed-ready`)
- Draft tip **#998** (`cursor/mise-due-time-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused localization suite — **6/6** pass; assertion call sites from
  source in the fail-closed test: **4**; whole suite assert sites: **37**
- `npm test` — 966 total / 959 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1744** → **#1745** → **this PR** (due-time calendar timezone
fail-closed soft-seq).

## Ready PR

- soft-seq stacked on tip #1745 `@ 43124a0c` on
  `cursor/mise-due-time-timezone-fail-closed-soft-seq-ready`.
