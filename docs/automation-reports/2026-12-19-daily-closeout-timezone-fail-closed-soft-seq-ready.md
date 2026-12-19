# Soft-seq ready: Daily closeout timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1576** (Fail closed daily closeout on invalid
restaurant timezones) onto tip **#1741**
(`cursor/mise-today-tasks-timezone-fail-closed-soft-seq-ready`).

## Defect

`buildDailyCloseoutSummary` only emptiness-checked `restaurantTimeZone` with
Unicode `.trim()`. Em-space / NBSP padding stayed truthy, then
`hourInTimeZone` caught Intl failure and fell back to UTC — which can flip
`progress` vs `closing` for the wrong local hour.

## Inventing proof

At `2026-08-03T20:00:00.000Z`:

- valid `America/New_York` → local hour 16 → **progress**
- Unicode-padded / invalid → UTC hour 20 → invented **closing**

## Recon

- Cherry-picked alone-OK commit `55ea5570` onto tip #1741 `@ 48e67e60`.
- Tip still emptiness-gated Daily closeout without Intl validation on the raw
  timezone; sibling Today-tasks / operating-date fail-closed helpers do not
  cover `dailyCloseout.ts`.
- Clean apply: `services/domain/dailyCloseout.ts`, `tests/dailyCloseout.test.ts`,
  and the alone inventing report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **5** (whole dailyCloseout suite assert sites: **23**).

## Supersedes

- Alone-OK **#1576** (`cursor/mise-daily-closeout-timezone-fail-closed-ready`)
- Draft tip **#993** (`cursor/mise-daily-closeout-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused dailyCloseout suite — **6/6** pass; assertion call sites from source
  in the fail-closed test: **5**
- `npm test` — 961 total / 954 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1740** → **#1741** → **this PR** (Daily closeout timezone
fail-closed soft-seq).

## Ready PR

- soft-seq @ `febb4783` on
  `cursor/mise-daily-closeout-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1741 `@ 48e67e60`.
