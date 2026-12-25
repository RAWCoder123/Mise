# POS soft-refresh fail-closed (2026-08-25)

## Gap

Soft-refresh load failure set `hubLoadError` and hid Square connection via
`hubReady ? integration : null`, so the OperationalHero fell through to
`pos.hero.connectSource` / `pos.status.squareReady`. Operators could read a
failed refresh as disconnected. The Square card also showed perpetual
`common.loading` while `!hubReady`, including the error state. The parent
mapping-review row separately swallowed queue failures and remained on
`pos.mappings.loading`, with no way to distinguish a failed count from a
request still in progress.

## Closed

- Hero presents unavailable copy and danger tone when hub load state is `error`
- Initial loads present an explicit checking state instead of implying Square is
  disconnected before session and connection authority arrive
- Notices, readiness, integration, and action messages render only after the
  active restaurant reaches a ready presentation state
- Load failures are tagged to the restaurant that produced them, and Square
  callback status is consumed once so it cannot be replayed after a switch
- Dedicated danger StatusNotice with `common.retry` + accessibility label
- Connect / disconnect / sync remain locked until `hubReady`
- Last-known integration retained in state for recovery; not rendered as
  authority while errored
- Retry preserves the unavailable state until a fresh authoritative status
  succeeds, so a slow retry never flashes a false disconnected state
- The Square action area says status is unavailable during failures instead of
  showing an indefinite loading placeholder
- Square card meta shows unavailable instead of endless loading on error
- Mapping-review count failures replace the indefinite loading row with the
  existing localized error copy and an inline Retry action
- POS status and mapping-review count load failures emit scoped
  `captureMiseError` telemetry
- EN / ES / zh-Hans: unavailable hero/status/meta strings, clearer load body,
  and a mapping-specific retry accessibility label

## Paths

- `app/settings/pos.tsx`
- `i18n/catalog.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/pilotUiSafety.test.ts`
- `docs/automation-reports/2026-08-25-pos-soft-refresh-fail-closed.md`

## Verification

- `npm run typecheck`: passed
- `node --test --import tsx tests/clientTenantSafety.test.ts tests/pilotUiSafety.test.ts tests/hubLoadState.test.ts`:
  18/18 passed
- `npm run security:static`: passed
- `npm run design:static`: passed
- `npm run qa:mobile-layout`: 27 routes passed at 390x844 with zero
  horizontal overflow
- `npm test`: 688 passed, 0 failed, 0 cancelled
