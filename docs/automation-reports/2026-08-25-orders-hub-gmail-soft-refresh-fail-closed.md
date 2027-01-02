# Orders hub Gmail soft-refresh fail-closed (soft-seq ready cut)

## Gap

On soft-refresh load failure, Orders hid restaurant-scoped rows via
`hubReady ? … : null/[]`. The drafts-lane Gmail card then fell through
`visibleEmailConnection?.status ?? "not_connected"` to **Link Gmail** / ready
copy. Operators could read a failed Orders refresh as a disconnected sender.
Empty lane states also claimed “no drafts / no sent / no history” while the hub
was unavailable. Clearing `loadError` at the start of retry could also restore
ready authority before a successful reload.

## Closed

- Restaurant-scoped `hubLoadErrorRestaurantId` drives hub error; Retry clears
  only after an accepted success (Greptile P1 pattern from POS/Gmail/Settings)
- Gmail card presents **Unavailable** (danger tone) when hub load state is `error`
- Link / Manage / Reconnect CTA is suppressed while unavailable (RetryNotice remains)
- Lane empty states are suppressed while unavailable so failed refresh is not
  presented as an empty restaurant
- `captureMiseError` records load failures with Orders flow metadata
- Last-known email connection remains in state for recovery and is not rendered
  as authority while errored
- EN / ES / zh-Hans catalog keys for unavailable title and body
- Soft contested tip evidence preserved: pilot readiness soft-refresh
  invalidation, `OrdersPilotReadinessNotice`, and fail-closed readiness on load
  failure

## Paths

- `app/(tabs)/orders.tsx`
- `i18n/catalog.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/pilotUiSafety.test.ts`
- `tests/ordersUi.test.ts`
- `docs/automation-reports/2026-08-25-orders-hub-gmail-soft-refresh-fail-closed.md`

## Coordination

- Soft-seq invent of draft **#166** onto tip **#1948**
  (`cursor/mise-settings-hub-soft-refresh-fail-closed-soft-seq-ready` @ `812d6b86`)
- Does not redo Settings hub (#165 / **#1948**), Gmail detail (#163 / **#1946**–
  **#1947**), or POS detail (#164 / **#1945**)
- Supersedes draft **#166**; do not also merge #166

## Next related

1. Soft-seq the next alone-OK draft that stacks cleanly onto this tip, or the
   next App Store / TestFlight blocker not covered by **#1944**.
2. Avoid contested receive #670/#1108–#1109 and leave-alone approval pairing
   #1365/#1366.
