# Soft-seq ready: Demo waste recording timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1588** (Fail closed demo waste recording on invalid
restaurant timezones; draft tip **#1006**) onto tip **#1752**
(`cursor/mise-demo-sales-date-timezone-fail-closed-soft-seq-ready`).

## Defect

Demo `recordInventoryEvent` defaulted omitted restaurant timezones to `"UTC"`
when dating projection-applied waste activity windows. Invalid or
Unicode-padded IANA names previously reached `toDateKeyInTimeZone`'s catch
fallback and invented a UTC calendar day.

Two waste events at `2026-10-31T10:00:00.000Z` and `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → distinct days `2026-10-31` and `2026-11-01` →
  `repeatedRecently` / attention true (`Waste pattern needs review`)
- missing / empty / em-space-padded / invalid previously invented UTC → both
  collapse to `2026-10-31` and suppress attention; now throws

## Recon

- Cherry-picked alone-OK commit `700f5ecf` onto tip #1752 `@ a07a1186`.
- Conflict in `services/repositories/demoRepository.ts` around the waste
  attention block: tip uses attributed `candidate` after supplier-receipt
  stamping; alone-OK used raw `input`.
- Resolution kept tip `candidate.eventType` / `candidate.effectiveAt` and
  replaced `?.timezone ?? "UTC"` with pre-mutation `wasteTimeZone!` from
  `requireRestaurantTimeZoneForDemoWasteRecording`. No migrations.
- Tip already fail-closes `toDateKeyInTimeZone` and requires allowlisted waste
  reason codes; inventing proof adapted to drop UTC-inventing equals on padded
  / invalid zones, seed `reasonCode: "spoilage"`, and mutate timezone after
  capturing a verified item so `fetchRestaurantData`'s sales-date refresh is
  not the path under test.

## Supersedes

- Alone-OK **#1588** (`cursor/mise-demo-waste-recording-timezone-fail-closed-ready`)
- Draft tip **#1006** (`cursor/mise-demo-waste-recording-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoWasteRecordingTimezone.test.ts` — **1/1** pass; assertion
  call sites from source: **17** (inventing proofs: Tokyo/UTC boundary equals,
  padded.trim equal, five fail-closed rejects)
- `npm test` — 971 total / 964 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1752** → **this PR**. Close #1588/#1006 when this merges; do
not also merge those. Prefer this over merging #1588 alone onto main while the
timezone soft-seq tip stack remains open. Scout the next alone-OK timezone /
demo fail-closed cut not already soft-seq'd onto this tip.
