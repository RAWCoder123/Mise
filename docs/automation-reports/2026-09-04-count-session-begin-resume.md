# Count session begin-or-resume soft-seq (2026-12-31)

Tip: `cursor/mise-count-session-begin-resume-soft-seq-ready`
Stacked on: `cursor/mise-inventory-usage-ledger-soft-seq-ready` (#1966)
Supersedes draft: #384 `cursor/mise-count-session-begin-resume`

## Problem

Starting an inventory count while a session is already `in_progress` or
`submitted` raised `A count session is already open for this restaurant`.

- The Start count screen surfaced the raw error (or a misleading canonical-unit
  start error) instead of resuming the open sheet.
- Hosted `operational-workflows` wrapped the Postgres unique-open guard as a
  generic 500 `Unexpected function error.`, so clients could not detect the race.
- Multi-device or stale-UI Start presses left operators stuck off the open session.

## Fix

- Application `beginOrResumeInventoryCountSession` returns the open session when
  one already exists, including after a begin race.
- Count UI uses that helper; resumed Start restores drafts via
  `syncDraftsFromDetail`, while a fresh Start keeps tip empty draft seeding.
- EN/ES/zh-Hans resumed vs started notices; Start no longer shows raw begin errors.
- Edge maps the open-session RPC race to HTTP 409 with the operator-facing message.
- Demo begin is idempotent and returns the existing open session.

## Tip adaptations

- Preserve tip soft-refresh / draft-preserve / count-session source authority and
  inventory usage/adjustment/waste/receipt preflight stack through #1966.
- Keep tip `claimMutationReadiness` + `openSessionIdRef` wiring on Start.
- Resume restores saved line drafts; new starts still clear counted drafts.

## Verification

- `npm run typecheck`
- invent pins 18 assert call sites from source (14 resume UI + 4 domain helper)
- `npm test` 1995/1995 (tip #1966 recorded 1993; +2)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Notes

- No migration. Distinct from scoped counts (#358), count history (#290), and
  opening notes (#300).
- Does not invent MOQ/lead_time/expiration.
- Close draft #384 when this soft-seq PR merges; do not also merge #384.
