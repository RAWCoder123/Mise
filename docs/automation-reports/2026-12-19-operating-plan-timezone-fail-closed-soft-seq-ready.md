# Soft-seq ready: Operating plan timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1578** (Fail closed operating plan on invalid
restaurant timezones) onto tip **#1743**
(`cursor/mise-daily-phase-brief-timezone-fail-closed-soft-seq-ready`).

## Defect

`buildDailyOperatingPlan` called `hourInTimeZone` with the raw
`restaurantTimeZone` and never validated it. Em-space / NBSP padding stayed
truthy through a Unicode `.trim()` emptiness gate, then `hourInTimeZone`
caught Intl failure and fell back to UTC — which invents `before_lunch`
(UTC hour 13) instead of `before_prep` (America/New_York hour 9) at
`2026-08-03T13:00:00.000Z`. An urgent `finish_setup` task assigns
`serviceWindow` from `currentWindow`, so the invented hour changes the plan
item window.

## Inventing proof

At `2026-08-03T13:00:00.000Z`:

- valid `America/New_York` → local hour 9 → **before_prep**
- Unicode-padded / invalid → UTC hour 13 → invented **before_lunch**

## Recon

- Cherry-picked alone-OK commit `376141a0` onto tip #1743 `@ f538d7cd`.
- Tip still called `hourInTimeZone` without Intl validation on the raw
  timezone; sibling daily-closeout / daily-phase-brief / Today-tasks /
  operating-date fail-closed helpers do not cover `operatingPlan.ts`.
- Clean apply: `services/domain/operatingPlan.ts`,
  `tests/operatingPlan.test.ts`, and the alone inventing report. No conflict
  markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **11** (whole operatingPlan suite assert sites: **86**).

## Supersedes

- Alone-OK **#1578** (`cursor/mise-operating-plan-timezone-fail-closed-ready`)
- Draft tip **#995** (`cursor/mise-operating-plan-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused operatingPlan suite — **10/10** pass; assertion call sites from
  source in the fail-closed test: **11**; whole suite assert sites: **86**
- `npm test` — 963 total / 956 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1742** → **#1743** → **this PR** (Operating plan timezone
fail-closed soft-seq).

## Ready PR

- soft-seq @ `14adc5e555510cd301d2baa14ca8cf742ddf5f7e` on
  `cursor/mise-operating-plan-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1743 `@ f538d7cd`.
