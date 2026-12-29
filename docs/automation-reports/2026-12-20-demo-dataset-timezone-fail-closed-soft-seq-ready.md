# Soft-seq ready: Demo dataset rebuild timezone fail-closed (2026-12-20)

## Intent

Soft-seq alone-OK **#1591** (Fail closed demo dataset rebuild on invalid
restaurant timezones; draft tip **#1009**) onto tip **#1755**
(`cursor/mise-demo-operating-date-timezone-fail-closed-soft-seq-ready`).

## Defect

Demo `applyDefaultDemoDataset` defaulted omitted restaurant timezones to
`DEMO_RESTAURANT_TIME_ZONE` (`America/New_York`) when dating reference-dataset
POS sales and delivery history. Invalid or Unicode-padded IANA names
previously reached `toDateKeyInTimeZone`'s catch fallback and invented a UTC
calendar day.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → current-day sale date `2026-11-01`
- missing / empty previously invented DEMO America/New_York → `2026-10-31`;
  now throws
- em-space-padded / invalid previously invented UTC → `2026-10-31`; now throws

## Recon

- Cherry-picked alone-OK commit `14e89970` onto tip #1755 `@ a1a53035`.
- Applied cleanly (no conflicts; no migrations).
- Tip already fail-closes `toDateKeyInTimeZone`; inventing-proof comments
  adapted to emphasize the remaining inventing path
  (`?? DEMO_RESTAURANT_TIME_ZONE`) while keeping the same fail-closed throws
  and Tokyo / NYC / UTC boundary equals.

## Supersedes

- Alone-OK **#1591** (`cursor/mise-demo-dataset-timezone-fail-closed-ready`)
- Draft tip **#1009** (`cursor/mise-demo-dataset-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoDatasetTimezone.test.ts` — **1/1** pass; assertion
  call sites from source: **14** (Tokyo current-day sale equals, UTC/NYC
  boundary equals, DEMO dataset zone equal, padded.trim equal, five
  fail-closed throws, seed restaurant ok, seeded current-day sale equals,
  plus restaurant ok and current-day sale presence ok)
- `npm test` — 974 total / 974 pass / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1755** → **this PR**. Close #1591/#1009 when this merges; do
not also merge those. Prefer this over merging #1591 alone onto main while the
timezone soft-seq tip stack remains open. Scout the next alone-OK timezone /
demo fail-closed cut not already soft-seq'd onto this tip (likely #1010 /
delivery-evidence timezone draft, or the next alone-OK after #1591).
