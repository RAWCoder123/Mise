# Soft-seq ready: Home greeting timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1580** (Fail closed Home greeting on invalid
restaurant timezones) onto tip **#1744**
(`cursor/mise-operating-plan-timezone-fail-closed-soft-seq-ready`).

## Defect

Home greeting classified morning / afternoon / evening via
`hourInTimeZone` on the raw restaurant timezone. Em-space / NBSP padding
stayed truthy through a Unicode `.trim()` emptiness gate, then
`hourInTimeZone` caught Intl failure and fell back to UTC — which invents
`afternoon` (UTC hour 15) instead of `morning` (America/New_York hour 11)
at `2026-07-19T15:30:00.000Z`.

Sibling operating-plan (#1744 / #1578), daily-closeout (#1742 / #1576),
daily phase briefs (#1743 / #1577), Today tasks (#1741 / #1579), and
operating dates (#1740 / #1575) own the same pattern for their callers and
do not cover this one.

## Inventing proof

At `2026-07-19T15:30:00.000Z`:

- valid `America/New_York` → local hour 11 → **morning**
- Unicode-padded / invalid → UTC hour 15 → invented **afternoon**

## Recon

- Cherry-picked alone-OK commit `578f8851` onto tip #1744 `@ b033ada4`.
- Tip still called `hourInTimeZone` without Intl validation for Home
  greeting; sibling timezone fail-closed helpers do not cover
  `homeGreeting.ts`.
- Clean apply: `services/domain/homeGreeting.ts`, `app/(tabs)/home.tsx`,
  `i18n/catalog.ts`, `tests/homeGreeting.test.ts`, and the alone inventing
  report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed test:
  **6** (whole homeGreeting suite assert sites: **9**).

## Supersedes

- Alone-OK **#1580** (`cursor/mise-home-greeting-timezone-fail-closed-ready`)
- Draft tip **#997** (`cursor/mise-home-greeting-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused homeGreeting suite — **2/2** pass; assertion call sites from
  source in the fail-closed test: **6**; whole suite assert sites: **9**
- `npm test` — 965 total / 958 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1743** → **#1744** → **this PR** (Home greeting timezone
fail-closed soft-seq).

## Ready PR

- soft-seq @ `e3edf96bf66b11b91f1cd1a95fae9c7c602bdf05` on `cursor/mise-home-greeting-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1744 `@ b033ada4`.
