# POS soft-refresh fail-closed (soft-seq 2026-12-31)

## Gap

Soft-refresh load failure hid Square connection via hub readiness, so the
OperationalHero fell through to `pos.hero.connectSource` /
`pos.status.squareReady`. Operators could read a failed refresh as disconnected.
The Square card also showed perpetual `common.loading` while `!hubReady`,
including the error state. Mapping-review queue failures remained on
`pos.mappings.loading` with no retry distinction.

## Closed

- Hero presents unavailable copy and danger tone when hub load state is `error`
- Initial loads present an explicit checking state instead of implying Square is
  disconnected before session and connection authority arrive
- Notices, readiness, integration, and action messages render only after the
  active restaurant reaches a ready presentation state
- Load failures are tagged to the restaurant that produced them, and Square
  callback status is consumed once so it cannot be replayed after a switch
- Dedicated danger StatusNotice with `common.retry` + accessibility label
- Connect / disconnect / sync remain locked until presentation-ready
- Last-known integration retained in state for recovery; not rendered as
  authority while errored
- Retry preserves the unavailable state until a fresh authoritative status
  succeeds, so a slow retry never flashes a false disconnected state
- Square card meta and action area show unavailable instead of endless loading
- Mapping-review count failures replace indefinite loading with localized error
  copy and inline Retry
- POS status and mapping-review count load failures emit scoped
  `captureMiseError` telemetry
- EN / ES / zh-Hans unavailable hero/status/meta strings and retry labels

## Soft contested with tip #1943

Kept tip Square non-itemized refund attention, planning-sync stale attention,
`PosDepletionDiagnosticsCard`, and sync planning-stale messaging. Those surfaces
now gate on `hubPresentationReady` the same way connection authority does.

## Paths

- `app/settings/pos.tsx`
- `i18n/catalog.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/pilotUiSafety.test.ts`
- `docs/automation-reports/2026-08-25-pos-soft-refresh-fail-closed.md`

## Supersedes

Draft **#164** (and its false not-connected soft-refresh presentation).

## Verification

- `npm run typecheck`
- focused `node --test` on clientTenantSafety / pilotUiSafety / hubLoadState
- `npm test`
- `npm run security:static`
- `npm run design:static`
