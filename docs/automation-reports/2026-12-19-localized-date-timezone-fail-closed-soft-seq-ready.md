# Soft-seq ready: Localized date timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1582** (Fail closed localized dates on invalid restaurant
timezones) onto tip **#1746**
(`cursor/mise-due-time-timezone-fail-closed-soft-seq-ready`).

## Defect

`formatLocalizedDate` caught Intl failures, stripped the rejected `timeZone`,
and reformatted in the host zone. Unicode-padded or invalid restaurant IANA
names could therefore invent the wrong calendar day near timezone boundaries.

Sibling due-time calendar (#1746 / #1581), Home greeting (#1745 / #1580),
operating-plan (#1744 / #1578), daily phase briefs (#1743 / #1577), daily
closeout (#1742 / #1576), Today tasks (#1741 / #1579), and operating dates
(#1740 / #1575) own the same pattern for their callers and do not cover this
`formatLocalizedDate` strip-and-retry path.

## Inventing proof

At `2026-07-20T01:00:00.000Z` on a UTC host:

- valid `America/New_York` → **Jul 19**
- padded `\u2003America/New_York\u2003` previously stripped TZ and invented
  **Jul 20**; now **—**
- invalid `Not/A_Real_Zone` previously invented **Jul 20**; now **—**

## Recon

- Cherry-picked alone-OK commit `77da5675` onto tip #1746 `@ 41eed40e`.
- Tip still stripped invalid `timeZone` inside `formatLocalizedDate` and
  reformatted in the host zone; due-time fail-closed does not cover general
  date labels.
- Clean apply: `i18n/formatters.ts`, `tests/localization.test.ts`, and the
  alone inventing report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed proofs:
  **4** (`formatLocalizedDate` valid NY / padded / invalid / not-a-date);
  whole localization suite assert sites: **39**; tests: **6**.

## Supersedes

- Alone-OK **#1582** (`cursor/mise-localized-date-timezone-fail-closed-ready`)
- Draft tip **#999** (`cursor/mise-localized-date-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused localization suite — **6/6** pass; assertion call sites from
  source in the fail-closed proofs: **4**; whole suite assert sites: **39**
- `npm test` — 966 total / 959 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1746** → **this PR**. Close #1582/#999 when this merges; do
not also merge those. Prefer this over merging #1582 alone onto main while the
timezone soft-seq tip stack remains open.
