# Gmail soft-refresh fail-closed polish (2026-08-25)

Updated 2026-12-25 with the authoritative OAuth-return extension.

- Baseline: `origin/main` at `78da7376` (also the branch merge base)
- Code head: `6a7e1008` (A→B→A Gmail action fix). The results under
  "Verification" were recorded at `c185eb19` and predate the final review fixes;
  later focused results are listed under those fixes.
- Branch: `cursor/mise-gmail-soft-refresh-fail-closed` (draft PR #163)

## Problem

On soft-refresh load failure, Gmail settings cleared the visible connection via
`hubReady ? connection : null` and fell through to status `not_connected`. That
looked like a disconnected sender even when the prior load was connected, and
the load-error notice had no dedicated Retry action distinct from the status card.

Separately, a `gmail=connected` OAuth return showed a success notice before the
active restaurant's connection record had been loaded and checked.

## Change

### Soft-refresh failure

- Keep last-known `connection` in component state on soft-refresh failure.
- Fail closed for mutations via shared hub readiness (`hubReady` / `actionsEditable`).
- Present status as `unavailable` (EN/ES/zh-Hans) instead of `not_connected`.
- Show a dedicated danger `StatusNotice` with Retry when `hubLoadError`.
- Capture load failures with `captureMiseError` for observability.
- Do not surface mutation notices over an active load-error retry surface.

### Authoritative OAuth return

The return query is treated as an untrusted provider result, not as connection
authority.

| Return and read outcome | Screen |
| --- | --- |
| `gmail=connected`, read pending | Neutral "verifying" notice, marked busy; demo disclosure stays visible |
| `gmail=connected`, accepted read is `connected` | Success notice |
| `gmail=connected`, accepted read is anything else | "Connection not confirmed" warning |
| `gmail=connected`, read fails | Unavailable state with Retry; verification stays pending until a read succeeds |
| `gmail=connection_failed` | "Not connected" warning and a refresh; never success |

- A return is processed once per mounted screen, only after a restaurant exists.
- The pending return is bound to its restaurant and cleared on restaurant switch.
- Existing request-generation and active-restaurant guards reject late responses.
- `fetchEmailConnectionState` validates `restaurantId` before repository access.
- OAuth scopes, callback functions, send behavior, and database schema are unchanged.

### Final whole-branch review fixes

- A load error now stays in force until an accepted successful read. Retry,
  foreground, and focused reads no longer clear it when they start, so retained
  authority cannot reappear while recovery is in flight. A `gmail=connected`
  return that arrives during an existing load error therefore keeps the
  unavailable state until its read succeeds.
- The verified success notice carries the restaurant it was verified for. A later
  accepted read that is null, `not_connected`, `needs_reauth`, or `restricted`
  removes it. Mutation and provider notices are not affected.
- The focus effect no longer depends on `loadedRestaurantId`, so clearing or
  restoring authority does not start another read. An unprocessed `gmail` return
  owns the initial read, and focus does not race it.
- Connect, disconnect, and refresh release the action lock and busy state only
  when both their restaurant and their action generation are still current. A
  restaurant switch retires running actions.
- `6a7e1008` applies the same two-part check, `isGmailActionCurrent`, to every
  connect and disconnect continuation and failure notice, not only to cleanup.
  Before it, a result that arrived after an A→B→A switch passed the
  restaurant-only check and could update A's state, show a notice, or open the
  authorization URL. Connect now also re-checks after `Linking.canOpenURL`,
  before `Linking.openURL`. Refresh results remain protected by the request
  generation in `load`.
- The verifying notice is a single accessible element and uses `aria-busy`, which
  React Native maps to its busy state and React Native Web writes to the DOM. The
  earlier `accessibilityState` busy value was dropped on web.

Checks run for `6a7e1008` on 2026-12-25, Linux, Node v22.24.0:

| Command | Result |
| --- | --- |
| `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts` | 23 tests: 23 pass, 0 fail, 0 cancelled, 0 skipped |
| `npm run typecheck` | Pass (exit 0) |
| `npm run security:static` | Pass (exit 0) |
| `npm run security:backend` | Pass (exit 0) |
| `npm run design:static` | Pass (exit 0) |
| `git diff --check` | Pass (exit 0) |
| `npm test` (one run) | Exit 1: 695 tests, 688 pass, 0 fail, 7 cancelled (the recalculation group described below) |

`qa:routes` and `qa:mobile-layout` were not rerun.

## Paths

- `app/settings/gmail.tsx`
- `services/presentation/gmailReturnVerification.ts`
- `services/application/orders.ts`
- `i18n/catalog.ts`
- `tests/gmailReturnVerification.test.ts`
- `tests/gmailClient.test.ts`
- `tests/clientTenantSafety.test.ts`
- `docs/superpowers/specs/2026-12-25-gmail-return-verification-design.md`
- `docs/superpowers/plans/2026-12-25-gmail-return-verification.md`

## Commits

| Commit | Subject |
| --- | --- |
| `ba3312b6` | Fail closed Gmail soft-refresh without false not-connected status |
| `9566e893` | Merge `origin/main` into the branch |
| `271c4a64` | docs: design Gmail return verification |
| `23db81ed` | docs: plan Gmail return verification |
| `e1cf7f6b` | fix: verify Gmail return against backend state |
| `ed1fda0a` | test: harden connection_failed Gmail return verification cases |
| `6a30e178` | fix: show Gmail success only after verification |
| `c185eb19` | fix: address Gmail return verification review findings |
| `55816110` | docs: record Gmail return verification |
| `4ec85c6a` | fix: close Gmail return verification review gaps |

| `b7fbb12a` | docs: record final Gmail review fixes |
| `6a7e1008` | fix: reject late Gmail action results after A-B-A restaurant switches |

The commit that updates this report follows `6a7e1008` and changes only this file.

## Verification

Run on 2026-12-25 at `c185eb19`, Linux, Node v22.24.0. These counts do not cover
`4ec85c6a`; final counts are pending a fresh verification run.

| Command | Result |
| --- | --- |
| `npm run typecheck` | Pass (exit 0) |
| `npm run security:backend` | Pass (exit 0) |
| `npm run security:static` | Pass (exit 0) |
| `npm run design:static` | Pass (exit 0) |
| `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts` | 14 tests: 14 pass, 0 fail, 0 cancelled, 0 skipped |
| `npm run qa:routes` | Pass: 20 of 20 routes returned HTTP 200 |
| `npm run qa:mobile-layout` | Pass: 27 routes at 390x844, `overflowX=0` on all |
| `npm test` | Intermittent, see below |
| `git diff --check` | Pass (exit 0); `git diff --check 78da7376..HEAD` also exit 0 |

### Full suite

`npm test` was run four times on the same commit.

| Run | Exit | Tests | Pass | Fail | Cancelled | Skipped |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 686 | 686 | 0 | 0 | 0 |
| 2 | 1 | 686 | 679 | 0 | 7 | 0 |
| 3 | 1 | 686 | 679 | 0 | 7 | 0 |
| 4 | 1 | 686 | 679 | 0 | 7 | 0 |

The full suite is therefore not reliably green. Cancelled tests did not pass.

`tests/recalculationCycles.test.ts` run alone gave 11 tests: 4 pass, 0 fail,
7 cancelled. The cancelled tests are the known recalculation timeout group
(tests 5 to 11 in that file), each reporting
`Promise resolution is still pending but the event loop has already resolved`.
`withTimeout` unrefs its timer, which is consistent with that message. Why run 1
completed all of them was not established.

That test file, `services/application/recalculationCycles.ts`,
`services/domain`, `package.json`, `package-lock.json`, and `tsconfig.json` have
no diff against `78da7376`, so this branch did not change the code under those
tests. The baseline itself was not executed separately. The area was left as is.

## Limitations

Exercised for real: the typecheck, static checks, Node tests, a local Expo web
server, and headless Chrome layout measurement.

What those runs do not show:

- `qa:routes` checks the served app shell only. It does not render a screen.
- `qa:mobile-layout` loads `/settings/gmail` without a `gmail` query. It checks
  layout, runtime errors, and non-sparse text, not which Gmail state rendered.
- The screen orchestration (verifying, success, warning, Retry, restaurant
  switch, focus, action continuations and cleanup) is covered by source-contract
  assertions, not by a running app. Only the pure helpers in
  `gmailReturnVerification.ts` are tested behaviorally. No A→B→A switch was
  exercised in a running app.

What the action guard does not do:

- It discards a late result; it does not cancel the backend request. A connect or
  disconnect may still have taken effect on the server. If A's reload read the
  connection before a late disconnect applied, the screen can show the earlier
  status until the next focus, foreground, or manual refresh.
- A restaurant switch after `Linking.openURL` has been called cannot retract the
  authorization page.

Not verified:

- Hosted Google OAuth, including a real redirect back to the app.
- Any live Supabase or Gmail backend call.
- A physical iOS or Android device, or a simulator or native build.
- Screen reader announcement of the busy and notice states.
- Native-speaker review of the Spanish and Simplified Chinese strings.

Resolved in `4ec85c6a`:

- Busy semantics of the verifying notice on web and native. Screen reader
  announcement itself remains unverified, as listed above.

Known minor follow-ups:

- A second return with the same value on the same mounted screen is not
  reprocessed. Status still refreshes on app focus.
- Verifying copy length on narrow phones.
- No dedicated test for absent-result precedence; restaurant ID validation is
  covered by a source assertion only.
