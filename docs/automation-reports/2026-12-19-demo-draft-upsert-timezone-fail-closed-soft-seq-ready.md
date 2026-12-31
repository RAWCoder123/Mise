# Soft-seq ready: Demo draft upsert timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1586** (Fail closed demo draft upsert on invalid restaurant
timezones; draft tip **#1004**) onto tip **#1750**
(`cursor/mise-drafts-timezone-fail-closed-soft-seq-ready`).

## Defect

`approveRecommendationInDemoState` defaulted a missing restaurant timezone to
`DEMO_RESTAURANT_TIME_ZONE` (`America/New_York`) and passed empty / invalid /
Unicode-padded IANA names into `nextDateKeyInTimeZone` → `toDateKeyInTimeZone`,
which catches Intl failure and invents a UTC calendar next-day delivery date
when approving a recommendation creates a new demo supplier draft.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → next delivery date `2026-11-02`
- missing restaurant via `?? DEMO_RESTAURANT_TIME_ZONE` → `2026-11-01`
- empty / padded `\u2003Asia/Tokyo\u2003` / invalid via UTC inventing →
  next delivery date `2026-11-01`

## Recon

- Cherry-picked alone-OK commit `6bdc2f71` onto tip #1750 `@ ba6c8435`.
- Auto-merged cleanly in `tests/demoWorkflows.test.ts`. No migrations.
- Adds `requireRestaurantTimeZoneForDemoDraftUpsert` in
  `services/demo/demoWorkflows.ts` before dating a newly created demo supplier
  draft. Emptiness uses `.trim()` only as a Boolean gate; Intl validates the
  raw IANA value so Unicode padding cannot invent a usable restaurant timezone.
  Does not default omitted zones to `DEMO_RESTAURANT_TIME_ZONE` or `"UTC"`.
- Assertion call sites derived from source in the focused fail-closed inventing
  proof: **10** (1 ok + 3 equal + 1 padded.trim equal + 5 throws); focused
  `demoWorkflows` suite: **11** tests / **88** assert sites.

## Supersedes

- Alone-OK **#1586** (`cursor/mise-demo-draft-upsert-timezone-fail-closed-ready`)
- Draft tip **#1004** (`cursor/mise-demo-draft-upsert-timezone-fail-closed`)
  when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoWorkflows.test.ts` — **11/11** pass; inventing proof
  assert sites from source: **10**
- `npm test` — 969 total / 969 pass / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1750** → **this PR**. Close #1586/#1004 when this merges; do
not also merge those. Prefer this over merging #1586 alone onto main while the
timezone soft-seq tip stack remains open. Next alone-OK soft-seq scout: demo
sales date timezone (#1587 / #1005) or the next ready timezone cut not already
on this tip.
