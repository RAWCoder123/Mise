# Operating plan restaurant timezone fail-closed (2026-12-06)

Branch: `cursor/mise-operating-plan-timezone-fail-closed-ready`
Base: `origin/main` @ `78da7376`
Ready-cut of draft **#995**.

## Defect

`buildDailyOperatingPlan` called `hourInTimeZone` with the raw
`restaurantTimeZone` and never validated it. Invalid or Unicode-padded IANA
names (for example `'\u2003America/New_York\u2003'`) stayed truthy through a
Unicode `.trim()` emptiness gate. `hourInTimeZone` catches Intl failure and
silently falls back to UTC, which can invent the wrong restaurant-local
service window (`before_prep` vs `before_lunch`).

Inventing proof at `2026-08-03T13:00:00.000Z`:

- `America/New_York` → local hour 9 → `before_prep`
- Unicode-padded / invalid → UTC hour 13 → `before_lunch`

An urgent `finish_setup` task assigns `serviceWindow` from `currentWindow`, so
the invented hour changes the plan item window.

Sibling waste analysis and supplier reliability already fail closed with Intl
validation on the raw timezone. Daily closeout (#993 / #1576) and daily phase
briefs (#994 / #1577) own the same pattern for their callers and do not cover
this one.

## Change

- `services/domain/operatingPlan.ts` — `requireRestaurantTimeZone`: empty →
  `Operating plan requires a restaurant timezone.`; invalid/padded →
  `Operating plan requires a valid restaurant timezone.` before
  `hourInTimeZone` can fall back to UTC.
- Do not Unicode-trim into a clean IANA identity. Intl validates the raw value
  so padding cannot invent a usable zone.
- Leave `hourInTimeZone` UTC fallback, daily-closeout, daily-phase-brief, and
  recalculation timezone tips alone (covered by #1576 / #993, #1577 / #994, and
  related).

## Verification

- Focused `tests/operatingPlan.test.ts` timezone proof: pass
  (assert call sites counted from source: 11)
- `npm run typecheck`: pass
- `npm run security:static` / `security:backend`: pass
- `npm run design:static`: pass
- `npm test`: 684 total / 677 pass / 0 fail / 7 cancelled
  (inherited recalculationCycles)
