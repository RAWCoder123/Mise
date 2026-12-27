# Soft-seq ready: Supplier draft delivery dates timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1585** (Fail closed supplier draft delivery dates on
invalid restaurant timezones; draft tip **#1003**) onto tip **#1749**
(`cursor/mise-supplier-spend-timezone-fail-closed-soft-seq-ready`).

## Defect

`buildDraftsFromRecommendations` defaulted omitted `options.timeZone` to
`"UTC"` and passed empty or Unicode-padded IANA names into
`nextDateKeyInTimeZone` / `toDateKeyInTimeZone`. Invalid zones are caught there
and fall back to `date.toISOString().slice(0, 10)`, inventing a UTC next-day
delivery date for supplier drafts.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → next delivery date `2026-11-02`
- omitted / empty / em-space-padded / invalid previously invented UTC next-day
  → `2026-11-01`; now throws

## Recon

- Cherry-picked alone-OK commit `183c78ff` onto tip #1749 `@ 642bc5ef`.
- Auto-merged cleanly in `services/domain/miseDomain.ts` and
  `tests/miseDomain.test.ts`. No migrations.
- Adds `requireRestaurantTimeZoneForDrafts` before dating; emptiness uses
  `.trim()` only as a Boolean gate; Intl validates the raw IANA value so
  Unicode padding cannot invent a usable restaurant timezone. Does not default
  omitted zones to `"UTC"`.
- Related `tests/miseDomain.test.ts` callers pass `DEMO_RESTAURANT_TIME_ZONE`.
- Assertion call sites derived from source in the focused fail-closed inventing
  proof: **9** (3 equal + 1 padded.trim equal + 5 throws); focused
  `algorithmBoundaries` suite: **7** tests / **53** assert sites.

## Supersedes

- Alone-OK **#1585** (`cursor/mise-drafts-timezone-fail-closed-ready`)
- Draft tip **#1003** (`cursor/mise-drafts-timezone-fail-closed`) when still
  open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/algorithmBoundaries.test.ts` — **7/7** pass; inventing proof
  assert sites from source: **9**
- Focused `tests/miseDomain.test.ts` — **44/44** pass
- `npm test` — 968 total / 961 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1749** → **this PR**. Close #1585/#1003 when this merges; do
not also merge those. Prefer this over merging #1585 alone onto main while the
timezone soft-seq tip stack remains open. Next alone-OK soft-seq scout:
demo draft upsert timezone (#1586 / #1004) or the next ready timezone cut not
already on this tip.
