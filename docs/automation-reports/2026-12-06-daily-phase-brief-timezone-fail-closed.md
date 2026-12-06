# Daily phase brief restaurant timezone fail-closed (2026-12-06)

Branch: `cursor/mise-daily-phase-brief-timezone-fail-closed-ready`
Base: `origin/main` @ `78da7376`
Ready-cut of draft **#994**.

## Defect

`buildDailyPhaseBriefs` only emptiness-checked `restaurantTimeZone` via
Unicode `.trim()`, then called `hourInTimeZone`. Invalid or Unicode-padded
IANA names (for example `'\u2003America/New_York\u2003'`) stayed truthy through
the emptiness gate. `hourInTimeZone` catches Intl failure and silently falls
back to UTC, which can invent the wrong restaurant-local daily brief phase
(`morning` vs `pre_service` vs `closing`).

Inventing proof at `2026-08-03T13:00:00.000Z`:

- `America/New_York` → local hour 9 → `morning`
- Unicode-padded / invalid → UTC hour 13 → `pre_service`

Sibling waste analysis and supplier reliability already fail closed with Intl
validation on the raw timezone. Daily closeout (#993 / #1576) owns the same
pattern for closeout phases and does not cover this caller.

## Change

- `services/domain/dailyPhaseBrief.ts` — `requireRestaurantTimeZone` mirrors the
  waste/supplier fail-closed contract: empty after trim rejects with the prior
  `Daily phase briefs require one restaurant timezone.`; invalid/padded IANA
  names reject with `Daily phase briefs require a valid restaurant timezone.`
  before `hourInTimeZone` can fall back to UTC.
- Do not Unicode-trim into a clean timezone identity. Intl validates the raw
  value so padding cannot invent a usable zone.
- Leave `hourInTimeZone` UTC fallback, daily-closeout, operating-plan, and
  recalculation timezone tips alone (covered by #1576 / #993, drafts #995, and
  related).

## Verification

- Focused `tests/dailyPhaseBrief.test.ts` timezone proof: pass
  (assert call sites counted from source: 26)
- `npm run typecheck`: pass
- `npm run security:static` / `security:backend`: pass
- `npm run design:static`: pass
- `npm test`: 684 total / 677 pass / 0 fail / 7 cancelled
  (inherited recalculationCycles)
