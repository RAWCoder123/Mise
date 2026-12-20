# Home greeting timezone fail-closed (2026-12-06)

Ready re-cut of draft **#997** onto current `origin/main`.

## Defect

`greetingKeyForNow` on Home passed `restaurant.timezone` into `hourInTimeZone`
without validating it. `hourInTimeZone` catches Intl failure and silently falls
back to the UTC hour. Unicode-padded IANA names stay truthy through a Unicode
`.trim()` emptiness gate
(`'\u2003America/New_York\u2003'.trim() === 'America/New_York'`) but fail Intl,
so the UTC fallback invents the wrong morning / afternoon / evening greeting.

Sibling waste analysis and supplier reliability already fail closed with Intl
on the raw timezone. Daily closeout (#993 / #1576), daily phase briefs
(#994 / #1577), operating plan (#995 / #1578), and today-tasks (#996 / #1579)
own the same pattern for their callers only.

## Inventing proof

At `2026-07-19T15:30:00.000Z`:

- valid `America/New_York` → local hour 11 → `morning`
- padded `\u2003America/New_York\u2003` via UTC fallback → hour 15 → invents
  `afternoon`

## Change

- `services/domain/homeGreeting.ts` — `greetingPeriodForNow` +
  `requireRestaurantTimeZone`: empty →
  `Home greeting requires a restaurant timezone.`; invalid/padded →
  `Home greeting requires a valid restaurant timezone.`
- Do **not** Unicode-trim into a clean IANA identity; Intl validates the raw
  value
- Home maps the period to catalog keys; on fail-closed error uses time-neutral
  `home.greeting.hello` (EN/ES/ZH) so Home does not crash and does not invent a
  time-of-day claim
- Leave `hourInTimeZone` last-resort UTC defense and sibling timezone tips alone

## Verification

- Focused homeGreeting timezone proof: pass (assert call sites from source: **9**)
- Focused `tests/homeGreeting.test.ts`: 2/2 pass
- `npm run typecheck` pass
- `npm run security:static` / `security:backend` pass
- `npm run design:static` pass
- `npm test`: 685 total / 678 pass / 0 fail / 7 cancelled (inherited recalculationCycles)

## Ownership

Owns home greeting timezone fail-closed only. Does **not** own today-tasks,
daily-closeout, daily-phase-brief, operating-plan, or global timezone helpers.

Close draft **#997** when this merges.
