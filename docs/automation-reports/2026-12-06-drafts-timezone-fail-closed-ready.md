# Supplier draft delivery-date timezone fail-closed ready-cut (2026-12-06)

Branch: `cursor/mise-drafts-timezone-fail-closed-ready`
Base: `origin/main` @ `78da7376`
Ready re-cut of draft **#1003**.

## Defect

`buildDraftsFromRecommendations` defaulted omitted `options.timeZone` to `"UTC"`
and passed empty or Unicode-padded IANA names into
`nextDateKeyInTimeZone` → `toDateKeyInTimeZone`, which catches Intl failure and
invents a UTC calendar delivery day.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → next delivery date `2026-11-02`
- omitted / empty / em-space-padded / invalid via UTC inventing →
  next delivery date `2026-11-01`

## Change

- `services/domain/miseDomain.ts` — `requireRestaurantTimeZoneForDrafts` rejects
  omitted/empty zones with `Supplier draft generation requires a restaurant timezone.`
  and invalid/padded IANA names with
  `Supplier draft generation requires a valid restaurant timezone.` before dating.
- Do not Unicode-trim into a clean IANA identity. Do not default omitted zones
  to `"UTC"`.
- Existing draft callers in `tests/miseDomain.test.ts` that previously omitted
  timezone now pass an explicit `DEMO_RESTAURANT_TIME_ZONE`.
- Leave supplier-spend (#1002 / #1584), operating-date util (#1001 / #1575),
  demo draft upsert (#1004), and global `hourInTimeZone` UTC fallback alone.

## Ownership

Owns supplier draft generation timezone fail-closed only.

## Verification

- Focused inventing proof in `tests/algorithmBoundaries.test.ts`
  (assertion call sites counted from source)
- `npm run typecheck`
- `npm run security:static` / `security:backend`
- `npm test`
