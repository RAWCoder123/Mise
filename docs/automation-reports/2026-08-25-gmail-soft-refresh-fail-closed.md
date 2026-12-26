# Gmail soft-refresh fail-closed polish (2026-08-25)

Updated 2026-12-26 with the final OAuth return and lifecycle review resolution.

- Baseline: `origin/main` at `78da7376` (also the branch merge base)
- Code head before this report update: `cae3b261` (final Gmail lifecycle
  resolution). The "Verification" section records historical runs at
  `c185eb19`; later runs are labeled by commit.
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

- A recognized query is claimed once while attached, only after a restaurant
  exists. A switch abandons that claim rather than verifying it against the next
  restaurant. The same result can be handled again after the query clears.
- Existing request-generation and active-restaurant guards reject late responses.
- `fetchEmailConnectionState` validates `restaurantId` before repository access.
- OAuth scopes, callback functions, send behavior, and database schema are unchanged.

### Earlier whole-branch review fixes

- A load error now stays in force until an accepted successful read. Retry,
  foreground, and focused reads no longer clear it when they start, so retained
  authority cannot reappear while recovery is in flight. A `gmail=connected`
  return that arrives during an existing load error therefore keeps the
  unavailable state until its read succeeds.
- The verified success notice carries the restaurant it was verified for. A later
  accepted read that is null, `not_connected`, `needs_reauth`, or `restricted`
  removes it. Mutation and provider notices are not affected.
- The focus effect no longer depends on `loadedRestaurantId`, so clearing or
  restoring authority does not restart the callback. That change alone did not
  guarantee one initial read: once the return marked the query processed, Expo
  Router could initialize its focus callback late and start a competing read.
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

### Lifecycle consolidation (`b52df9b8`)

- The return effect claims the initial OAuth return read. Focus defers to a
  recognized query, an active return read, or the return's claim on the current
  focus interval. That last claim covers late focus initialization even after
  the read and query have settled. Blur clears the interval claim so a later
  refocus can load normally once the query and read are clear. Foreground
  refresh also yields while a recognized query is attached or its read is active.
- The screen clears `gmail` only after a terminal result or an abandoned or
  superseded return. If the route is blurred, clearing waits for focus so the
  global router does not change another route's params. A `connected` return
  whose read failed stays pending for Retry; `connection_failed` is already a
  terminal provider outcome even if its status refresh is still running.
- Switch or unmount retires request and action generations, releases the lock,
  and retires read ownership. A successful demo connect or disconnect also
  retires any reads started before it committed; a later read can refresh it.
- Notices are checked during render against the active restaurant, hub
  readiness, and connection evidence. Accepted contradictory reads retire the
  evidence notices; unrelated provider and action notices for the same
  restaurant survive. Retry still takes precedence. While the new restaurant's
  first read is pending, loading or verification replaces the not-connected
  card.

The four focused test files passed 31/31; typecheck, backend and static security,
design static, and the diff check passed. The full suite reported 703 tests,
696 pass, zero failures, and the same seven recalculation cancellations
reproduced before this change. See the [lifecycle fix report](../../.superpowers/sdd/gmail-lifecycle-fix-report.md)
for RED/GREEN evidence and self-review.

### Final review status

The final review at `0bb20fa9` did not approve the draft for merge. It found two
remaining Important lifecycle gaps:

1. A new `gmail=connected` parameter reaches render before the passive return
   effect invalidates retained authority. An already-ready screen can therefore
   show its prior connected state and editable controls for one render before
   verification begins.
2. A superseded return read can retain its ownership ref until its obsolete
   promise settles. During that interval, a newer manual refresh may be accepted
   while later focus or foreground reads remain suppressed.

These are not production regressions because the PR remains draft and unmerged.
After multiple orchestration review/fix rounds, this cycle stops rather than
adding another unreviewed patch. The next cycle should start with behavioral
lifecycle tests for synchronous return invalidation and generation-bound return
read ownership, then fix both together before seeking another merge review.

Fresh coordinator verification after that review:

| Command | Result |
| --- | --- |
| `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts` | 31 pass, 0 fail, 0 cancelled |
| `npm run typecheck` | Pass |
| `npm run security:backend` | Pass |
| `npm run security:static` | Pass |
| `npm run design:static` | Pass |
| `npm run qa:routes` | 20 of 20 routes returned HTTP 200 |
| `npm run qa:mobile-layout` | 27 routes at 390x844, zero horizontal overflow |
| `git diff --check` and `git diff --check origin/main..HEAD` | Pass |
| `npm test` run 1 | Exit 1: 703 tests, 696 pass, 0 fail, 7 cancelled |
| `npm test` run 2 | Exit 1: 703 tests, 696 pass, 0 fail, 7 cancelled |

The two fresh full-suite runs are not passing runs. They reproduce the unrelated
recalculation cancellations described below and add no Gmail-focused failure.

### Final lifecycle resolution (`767866d8`, `cae3b261`)

The 2026-12-26 cycle added behavioral lifecycle tests and closed both Important
findings above:

- A new, unclaimed `gmail=connected` query drops retained authority during
  render, before a passive effect can paint the prior connected card or editable
  controls.
- Return-read ownership uses the same request generation that accepts the
  result. A newer read supersedes that ownership immediately, and an obsolete
  settlement cannot clear a newer owner.

The first final whole-branch review then found two additional Important cases.
Both were reproduced with failing tests and fixed in `cae3b261`:

- A new `gmail=connection_failed` query synchronously suppresses the prior
  success/provider notice while preserving the authoritative connected card.
  The failed-return warning appears after the query is claimed.
- Every read now retires only a superseded read-only Refresh lock. A stale
  refresh settlement cannot clear a newer action, while connect/disconnect
  mutation locks remain intact.

The final independent re-review reported no Critical or Important findings and
marked the branch **READY**. Its remaining Minor limitation is that the combined
restaurant-switch plus late-settlement sequence is covered by behavioral
transition helpers and source contracts, not a mounted-screen test.

TDD evidence:

- Initial lifecycle RED: 16 tests, 11 pass and 5 fail because the render and
  generation helpers did not exist.
- Final-review RED: 20 tests, 16 pass and 4 fail; the stale notice was returned
  and the refresh transitions were missing.
- Final focused GREEN: 40 pass, 0 fail, 0 cancelled, 0 skipped.

Fresh coordinator verification at `cae3b261`:

| Command | Result |
| --- | --- |
| `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts` | 40 pass, 0 fail, 0 cancelled, 0 skipped |
| `npm run typecheck` | Pass |
| `npm run security:backend` | Pass |
| `npm run security:static` | Pass |
| `npm run design:static` | Pass |
| `npm test` | 712 pass, 0 fail, 0 cancelled, 0 skipped |
| `npm run qa:routes` | 20 of 20 routes returned HTTP 200 |
| `npm run qa:mobile-layout` | 27 routes at 390x844, zero horizontal overflow |
| `git diff --check` and `git diff --check origin/main..HEAD` | Pass |

One earlier mobile-layout run was started concurrently with route smoke on cold
Expo servers and exited 1 because the first five routes returned zero rendered
text. The isolated rerun passed all 27 routes, and the final post-fix isolated
run passed again. This is recorded as a transient verification failure, not a
passing run.

## Paths

- `app/settings/gmail.tsx`
- `services/presentation/gmailReturnVerification.ts`
- `services/application/orders.ts`
- `i18n/catalog.ts`
- `tests/gmailReturnVerification.test.ts`
- `tests/gmailClient.test.ts`
- `tests/clientTenantSafety.test.ts`
- `.superpowers/sdd/gmail-lifecycle-fix-report.md`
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
| `3d4c1211` | docs: record Gmail A-B-A action fix |
| `b52df9b8` | fix: coordinate Gmail settings lifecycle and notice authority |
| `0bb20fa9` | docs: record Gmail lifecycle consolidation |
| `767866d8` | fix: drop Gmail authority at render and bind return reads to request generation |
| `cae3b261` | fix: hide stale Gmail notices on new returns and release superseded refresh locks |

## Verification

Run on 2026-12-25 at `c185eb19`, Linux, Node v22.24.0. These are historical
counts, not results for the later fixes. See the commit-specific checks above.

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

The historical runs included a local Expo web server and headless Chrome layout
measurement. The lifecycle consolidation ran the Node tests, typecheck, and
static checks; it did not rerun app or layout smoke tests.

What those runs do not show:

- `qa:routes` checks the served app shell only. It does not render a screen.
- `qa:mobile-layout` loads `/settings/gmail` without a `gmail` query. It checks
  layout, runtime errors, and non-sparse text, not which Gmail state rendered.
- The return decisions and read/refresh ownership transitions are tested
  behaviorally, while their screen wiring remains covered by source contracts
  rather than a mounted-screen test. This does not measure actual Expo
  focus/deep-link ordering, request counts, or A→B→A in a running app.

What the action guard does not do:

- It discards a late result; it does not cancel the backend request. A connect or
  disconnect may still have taken effect on the server. If A's reload read the
  connection before a late disconnect applied, the screen can show the earlier
  status until the next focus, foreground, or manual refresh.
- A restaurant switch or unmount after `Linking.openURL` has been called cannot
  retract the authorization page.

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

- Two identical query values without an observable clear between them cannot be
  distinguished. A same-valued return after the query clears can be processed.
- Verifying copy length on narrow phones.
- No dedicated test for absent-result precedence; restaurant ID validation is
  covered by a source assertion only.
