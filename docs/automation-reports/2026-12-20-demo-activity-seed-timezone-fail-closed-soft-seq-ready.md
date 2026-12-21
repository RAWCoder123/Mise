# Soft-seq ready: Demo activity seed timezone fail-closed (2026-12-20)

## Intent

Soft-seq alone-OK **#1589** (Fail closed demo activity seed on invalid
restaurant timezones; draft tip **#1007**) onto tip **#1753**
(`cursor/mise-demo-waste-recording-timezone-fail-closed-soft-seq-ready`).

## Defect

Demo `seedDemoActivityFromState` defaulted omitted restaurant timezones to
`"UTC"` when dating seed waste-activity windows. Invalid or Unicode-padded
IANA names previously reached `toDateKeyInTimeZone`'s catch fallback and
invented a UTC calendar day.

Two waste events at `2026-10-31T10:00:00.000Z` and `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → distinct days `2026-10-31` and `2026-11-01` →
  `repeatedRecently` / attention true (`Waste pattern needs review`)
- missing / empty / em-space-padded / invalid / orphan restaurant previously
  invented UTC → both collapse to `2026-10-31` and suppress attention; now
  throws

## Recon

- Cherry-picked alone-OK commit `81db71d6` onto tip #1753 `@ e16e2c24`.
- Applied cleanly (no conflicts; no migrations).
- Tip already fail-closes `toDateKeyInTimeZone`; inventing proof adapted to
  drop UTC-inventing equals on padded / invalid zones while keeping the
  `?? "UTC"` prior-path baseline for omitted zones and the seed-path
  fail-closed throws (including orphan restaurants).

## Supersedes

- Alone-OK **#1589** (`cursor/mise-demo-activity-seed-timezone-fail-closed-ready`)
- Draft tip **#1007** (`cursor/mise-demo-activity-seed-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoActivitySeedTimezone.test.ts` — **1/1** pass; assertion
  call sites from source: **18** (inventing proofs: Tokyo/UTC boundary equals,
  prior UTC collapse equals, padded.trim equal, seven fail-closed throws)
- `npm test` — 972 total / 965 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1753** → **this PR**. Close #1589/#1007 when this merges; do
not also merge those. Prefer this over merging #1589 alone onto main while the
timezone soft-seq tip stack remains open. Scout the next alone-OK timezone /
demo fail-closed cut not already soft-seq'd onto this tip (likely #1590 demo
operating date).
