# Soft-seq ready: operating-date timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1575** (Fail closed operating dates on invalid restaurant
timezones) onto tip **#1739**
(`cursor/mise-confirmation-apply-timezone-fail-closed-soft-seq-ready`).

## Defect

`toDateKeyInTimeZone` caught Intl failures and fell back to the UTC calendar
day, inventing the wrong operating date for empty, invalid, or Unicode-padded
restaurant IANA timezones. Today, operating plan/brief, waste windows,
findings, and inventory evidence all use this helper.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → **2026-11-01**
- padded `\u2003America/New_York\u2003` / invalid / empty via UTC fallback →
  invented **2026-10-31**

## Recon

- Cherry-picked alone-OK commit `d73c4682` onto tip #1739 `@ a1316201`.
- Tip still carried the UTC catch/fallback in `utils/format.ts`; no prior
  soft-seq had closed this helper.
- Clean apply: `utils/format.ts`, `tests/miseDomain.test.ts`, focused
  `tests/operatingDateTimeZoneFailClosed.test.ts`, and the alone inventing
  report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test
  file: **10**.

## Supersedes

- Alone-OK **#1575** (`cursor/mise-operating-date-timezone-fail-closed-ready`)
- Draft tip **#1001** (`cursor/mise-operating-date-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused operating-date timezone suite — **2/2** pass; assertion call sites
  from source: **10**
- `miseDomain` operating-dates assertion updated to expect fail-closed — passed
- `npm test` — 959 total / 952 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1738** → **#1739** → **this PR** (operating-date timezone fail-closed
soft-seq).

## Ready PR

- **#1740** @ `74dbb340` on
  `cursor/mise-operating-date-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1739 `@ a1316201`.
