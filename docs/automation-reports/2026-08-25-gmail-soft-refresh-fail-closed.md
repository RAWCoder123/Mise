# Gmail soft-refresh fail-closed (soft-seq 2026-12-31)

## Gap

Soft-refresh load failure hid Gmail connection via hub readiness, so the
connection card fell through to `settings.gmail.status.notConnected` /
sender "Not connected". Operators could read a failed refresh as disconnected
while connect and disconnect looked available again after a retry cleared the
error too early.

## Closed

- Connection badge presents **Unavailable** when hub load state is `error`
- Sender and last-verified rows show unavailable copy instead of not-connected
- Dedicated danger StatusNotice with `common.retry` + accessibility label
- Connect / disconnect remain locked until presentation-ready
- Last-known connection retained in state for recovery; not rendered as
  authority while errored
- Retry preserves the unavailable state until a fresh authoritative status
  succeeds, so a slow retry never flashes a false disconnected state
- Load failures are tagged to the restaurant that produced them
- Gmail connection load failures emit scoped `captureMiseError` telemetry
- EN / ES / zh-Hans unavailable status/detail strings and retry labels

## Soft contested with tip #1945

Kept tip Gmail connect / disconnect / OAuth return notices / AppState soft
refresh / demo disclosure / owner read-only notices. Fail-closed presentation
gates only the connection authority and mutation eligibility the same way POS
settings do on tip.

## Paths

- `app/settings/gmail.tsx`
- `i18n/catalog.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/gmailClient.test.ts`
- `tests/pilotUiSafety.test.ts`
- `docs/automation-reports/2026-08-25-gmail-soft-refresh-fail-closed.md`

## Supersedes

Draft **#163** fail-closed soft-refresh invent (return-verification lifecycle
commits on that draft remain deferred for a later soft-seq).

## Verification

- `npm run typecheck`
- focused `node --test` on clientTenantSafety / gmailClient / pilotUiSafety / hubLoadState
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
