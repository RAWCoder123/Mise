# Soft-seq ready: Demo operating date timezone fail-closed (2026-12-20)

## Intent

Soft-seq alone-OK **#1590** (Fail closed demo operating date on invalid
restaurant timezones; draft tip **#1008**) onto tip **#1754**
(`cursor/mise-demo-activity-seed-timezone-fail-closed-soft-seq-ready`).

## Defect

Demo `demoTimeZone` (used by `demoOperatingDate` / `demoCountEvidence`)
defaulted omitted restaurant timezones to `DEMO_RESTAURANT_TIME_ZONE`
(`America/New_York`) when dating insight and purchase-recommendation rebuild.
Invalid or Unicode-padded IANA names previously reached
`toDateKeyInTimeZone`'s catch fallback and invented a UTC calendar day.

At `2026-10-31T22:30:00.000Z`, with a POS sale dated `2026-11-01`:

- valid `Asia/Tokyo` → operating date `2026-11-01` → sales insight includes
  the sale
- missing restaurant previously invented DEMO America/New_York → `2026-10-31`
  → sale excluded; now throws
- empty / em-space-padded / invalid previously invented UTC → `2026-10-31` →
  sale excluded; now throws

## Recon

- Cherry-picked alone-OK commit `9af8fa10` onto tip #1754 `@ 8dc79c6f`.
- Applied cleanly (no conflicts; no migrations).
- Removed unused `DEMO_RESTAURANT_TIME_ZONE` import after `demoTimeZone` no
  longer falls back to it.
- Tip already fail-closes `toDateKeyInTimeZone`; inventing proof adapted to
  drop UTC-inventing equals on padded / invalid zones while keeping the DEMO
  America/New_York prior-path baseline for omitted restaurants and the
  demoTimeZone fail-closed throws.

## Supersedes

- Alone-OK **#1590** (`cursor/mise-demo-operating-date-timezone-fail-closed-ready`)
- Draft tip **#1008** (`cursor/mise-demo-operating-date-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoOperatingDateTimezone.test.ts` — **1/1** pass; assertion
  call sites from source: **14** (inventing proofs: Tokyo/NY/UTC boundary
  equals, prior DEMO America/New_York collapse equals, padded.trim equal, five
  fail-closed throws, plus seed restaurant ok and Tokyo insight ok)
- `npm test` — 973 total / 966 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1754** → **this PR**. Close #1590/#1008 when this merges; do
not also merge those. Prefer this over merging #1590 alone onto main while the
timezone soft-seq tip stack remains open. Scout the next alone-OK timezone /
demo fail-closed cut not already soft-seq'd onto this tip (likely #1591 demo
dataset rebuild timezone).
