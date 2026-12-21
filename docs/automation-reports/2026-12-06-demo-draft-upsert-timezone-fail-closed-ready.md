# Demo draft upsert timezone fail-closed ready-cut (2026-12-06)

Branch: `cursor/mise-demo-draft-upsert-timezone-fail-closed-ready`
Base: `origin/main` @ `78da7376`
Ready re-cut of draft **#1004**.

## Defect

`approveRecommendationInDemoState` defaulted a missing restaurant timezone to
`DEMO_RESTAURANT_TIME_ZONE` (`America/New_York`) and passed empty / invalid /
Unicode-padded IANA names into `nextDateKeyInTimeZone` → `toDateKeyInTimeZone`,
which catches Intl failure and invents a UTC calendar next-day delivery date.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → next delivery date `2026-11-02`
- missing restaurant via `?? DEMO_RESTAURANT_TIME_ZONE` → `2026-11-01`
- empty / padded `\u2003Asia/Tokyo\u2003` / invalid via UTC inventing →
  next delivery date `2026-11-01`

## Change

- `services/demo/demoWorkflows.ts` — `requireRestaurantTimeZoneForDemoDraftUpsert`
  rejects omitted/empty zones with `Demo draft upsert requires a restaurant timezone.`
  and invalid/padded IANA names with
  `Demo draft upsert requires a valid restaurant timezone.` before dating a newly
  created demo supplier draft.
- Do not Unicode-trim into a clean IANA identity. Do not default omitted zones
  to `DEMO_RESTAURANT_TIME_ZONE` or `"UTC"`.
- Focused inventing proofs in `tests/demoWorkflows.test.ts`.
- Leave supplier draft generation (#1003 / #1585), demo sales date (#1005),
  demo waste recording (#1006), and global `hourInTimeZone` UTC fallback alone.

## Ownership

Owns demo draft upsert timezone fail-closed only.

## Verification

- Focused inventing proof in `tests/demoWorkflows.test.ts`
  (assertion call sites counted from source)
- `npm run typecheck`
- `npm run security:static` / `security:backend`
- `npm test`
