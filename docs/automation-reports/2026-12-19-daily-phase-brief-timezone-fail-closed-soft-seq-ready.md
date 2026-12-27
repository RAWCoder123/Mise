# Soft-seq ready: Daily phase brief timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1577** (Fail closed daily phase briefs on invalid
restaurant timezones) onto tip **#1742**
(`cursor/mise-daily-closeout-timezone-fail-closed-soft-seq-ready`).

## Defect

`buildDailyPhaseBriefs` only emptiness-checked `restaurantTimeZone` with
Unicode `.trim()`. Em-space / NBSP padding stayed truthy, then
`hourInTimeZone` caught Intl failure and fell back to UTC — which can invent
the wrong Morning / Pre-Service / Closing brief phase for the wrong local hour.

## Inventing proof

At `2026-08-03T13:00:00.000Z`:

- valid `America/New_York` → local hour 9 → **morning**
- Unicode-padded / invalid → UTC hour 13 → invented **pre_service**

## Recon

- Cherry-picked alone-OK commit `7cc29907` onto tip #1742 `@ 03bd3a2f`.
- Tip still emptiness-gated Daily phase briefs without Intl validation on the
  raw timezone; sibling daily-closeout / Today-tasks / operating-date
  fail-closed helpers do not cover `dailyPhaseBrief.ts`.
- Clean apply: `services/domain/dailyPhaseBrief.ts`,
  `tests/dailyPhaseBrief.test.ts`, and the alone inventing report. No conflict
  markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **6** (whole dailyPhaseBrief suite assert sites: **26**).

## Supersedes

- Alone-OK **#1577** (`cursor/mise-daily-phase-brief-timezone-fail-closed-ready`)
- Draft tip **#994** (`cursor/mise-daily-phase-brief-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused dailyPhaseBrief suite — **6/6** pass; assertion call sites from
  source in the fail-closed test: **6**; whole suite assert sites: **26**
- `npm test` — 962 total / 955 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1741** → **#1742** → **this PR** (Daily phase brief timezone
fail-closed soft-seq).

## Ready PR

- soft-seq @ `16463e110131d7a489beb9a3276c93e3d9ae0055` on
  `cursor/mise-daily-phase-brief-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1742 `@ 03bd3a2f`.
