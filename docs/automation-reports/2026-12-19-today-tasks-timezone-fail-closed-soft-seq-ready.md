# Soft-seq ready: Today task timing timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1579** (Fail closed Today task timing on invalid
restaurant timezones) onto tip **#1740**
(`cursor/mise-operating-date-timezone-fail-closed-soft-seq-ready`).

## Defect

`classifyOperationalTodayTaskTiming` and `deriveOperationalTodayTasks` passed
`restaurantTimeZone` into `dateKeyInTimeZone` without validating it.
Unicode-padded IANA strings stay truthy through a Unicode `.trim()` emptiness
gate, then `dateKeyInTimeZone` catches Intl failure and falls back to the UTC
calendar date — inventing `overdue` instead of `today` for dueDate
`2026-07-18` at `2026-07-19T03:30:00.000Z` (still July 18 in
America/New_York).

## Inventing proof

At `2026-07-19T03:30:00.000Z` with dueDate `2026-07-18`:

- valid `America/New_York` → timing bucket **today**
- padded `\u2003America/New_York\u2003` via UTC fallback → invented **overdue**

## Recon

- Cherry-picked alone-OK commit `0ef8bcc5` onto tip #1740 `@ ca25709a`.
- Tip still classified Today task timing without a caller-side timezone gate;
  global `toDateKeyInTimeZone` fail-closed from #1740 does not cover this local
  `dateKeyInTimeZone` helper inside `todayTasks.ts`.
- Clean apply: `services/domain/todayTasks.ts`, `tests/todayTasks.test.ts`, and
  the alone inventing report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **7**.

## Supersedes

- Alone-OK **#1579** (`cursor/mise-today-tasks-timezone-fail-closed-ready`)
- Draft tip **#996** (`cursor/mise-today-tasks-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused todayTasks suite — **5/5** pass; assertion call sites from source in
  the fail-closed test: **7**
- `npm test` — 960 total / 953 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1739** → **#1740** → **this PR** (Today task timing timezone
fail-closed soft-seq).

## Ready PR

- **soft-seq** @ `ac16c740` on
  `cursor/mise-today-tasks-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1740 `@ ca25709a`.
