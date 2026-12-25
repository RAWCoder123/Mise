# Gmail return verification

## Context

Draft PR #163 already makes Gmail connection reads fail closed: a failed refresh renders the connection as unavailable, locks mutations, and offers Retry. The remaining trust gap is the OAuth return query. `gmail=connected` currently renders a success notice before the active restaurant's connection record has been loaded and verified.

## Decision

Continue PR #163 instead of creating overlapping work. Treat the URL query as an untrusted provider result, not connection authority. Show a neutral verification notice while Mise reloads the active restaurant's Gmail connection. Show success only when that accepted load returns a connection with `status: "connected"` for the same restaurant.

## Data flow

1. The settings route receives `gmail=connected` or `gmail=connection_failed`.
2. `gmail=connected` starts an authoritative `fetchEmailConnectionState` reload and shows verification in progress.
3. Existing request-generation and active-restaurant guards reject superseded responses.
4. An accepted connected record produces the success notice.
5. An accepted null, `not_connected`, `needs_reauth`, or `restricted` result produces a warning instead of success.
6. A read failure leaves the existing fail-closed unavailable state and Retry action in control.
7. `gmail=connection_failed` remains a warning and refreshes the card without claiming success.

## Boundaries

- Keep Gmail credentials and provider payloads server-side.
- Do not change OAuth scopes, callback functions, send behavior, or database schema.
- Keep demo mode explicit.
- Keep connect and disconnect unavailable until the restaurant-scoped hub is ready.
- Do not retry side-effecting Gmail operations automatically.

## Error handling and UX

- Loading: neutral “verifying” notice.
- Authoritative connected result: success notice.
- Authoritative non-connected result: warning with reconnect guidance.
- Load error: danger notice, unavailable status/details, locked mutations, explicit Retry.
- Late or cross-restaurant result: no state or notice update.

## Verification

- Behaviorally test the pure OAuth-return notice decision for loading, connected, non-connected, and error states.
- Pin the screen orchestration to accepted load outcomes and active-restaurant guards.
- Preserve existing Gmail backend, tenant-safety, localization, typecheck, static security/design, route, and mobile-layout checks.
- Run the full test suite and report failures or cancellations exactly.

## Rollback

The change is application and presentation logic only. Reverting the focused commits restores the prior notice behavior without data migration or backend cleanup.
