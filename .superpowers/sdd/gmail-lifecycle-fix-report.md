# Gmail settings lifecycle consolidation

Status: DONE_WITH_CONCERNS. Primary checkout base: `3d4c1211`. Code and tests:
`b52df9b8`. This report and the automation report are in the separate docs
commit. No changes were pushed.

## RED

From the primary checkout on Node v22.24.0, the four focused files were 23/23
green at the base. After adding and updating only the tests, this command
exited 1: 31 tests, 15 passed, 16 failed, none cancelled or skipped.

```sh
node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts
```

- Behavioral failures showed that accepted reads retained contradicted
  connected evidence and unrelated notices from the wrong restaurant. There
  was no synchronous notice presentation or recognized-return deferral
  decision. The existing restaurant/action-generation predicate still passed,
  including the added supersession and unmount assertions.
- Source failures exposed the old processed-query focus check, absence of
  terminal query consumption and unmount invalidation, no retirement of reads
  when a mutation starts, and unscoped notices rendered directly from state.

## GREEN

| Check | Result |
| --- | --- |
| Same four focused files | 31 passed, 0 failed, 0 cancelled, 0 skipped |
| `npm run typecheck` | Pass |
| `npm run security:backend` | Pass |
| `npm run security:static` | Pass |
| `npm run design:static` | Pass |
| `git diff --check` | Pass |
| `npm test` | Exit 1: 703 tests, 696 passed, 0 failed, 7 cancelled, 0 skipped |

The same seven `recalculationCycles` cancellations reproduced before editing
with `node --test --import tsx --test-reporter=dot 'tests/**/*.test.ts'`. They
reported pending promise resolution after the event loop resolved.

## Self-review

- Expo Router's focus hook waits for navigation state. The callback stays
  independent of `gmail` and `loadedRestaurantId`. It yields to the recognized
  param, an active return read, or the return's claim on that focus interval
  even after both read and query finish. A real blur clears the interval
  claim. The active read is token-checked so its late settlement cannot retire
  another return's read.
- `router.setParams({ gmail: undefined })` runs for a terminal attached query
  on the focused route only. A connected return with a read error stays
  pending for Retry; a provider failure is terminal without claiming the
  connection is currently disconnected. A query retired on restaurant change
  cannot bind to the new restaurant, which gets a normal status read.
- A layout-effect cleanup on change of scope or unmount invalidates both
  generations, releases the action lock, and retires the active identity and
  return-read ownership without setting state. All connect/disconnect
  awaits and catches still check restaurant and generation; in particular a
  retired `canOpenURL` continuation cannot call `openURL`.
- Connect and disconnect retire pre-mutation reads at entry. Demo connect
  and successful disconnect also retire reads that started mid-mutation before
  applying their authoritative state; a subsequent read can update it. An
  OAuth handoff is not an authoritative mutation result.
- Verified and demo-connected success carry `connected` evidence;
  disconnected success and the unconfirmed return warning carry
  `not_connected` evidence. Owner, action, and provider notices are scoped
  without a connection claim. The renderer filters notices synchronously,
  scopes load errors, and keeps Retry above other notices and the loading
  presentation above the not-connected card until the hub is ready.
- No callback, OAuth scope, send, schema, shared-hub, or catalog changes.

## Limitations

The lifecycle wiring is covered by source contracts, not by a mounted screen.
Actual Expo navigation timing and read counts, live Google OAuth, running
app/API behavior, and mobile layouts were not exercised in this wave. The
guards ignore late results; they do not cancel requests or retract a browser
launch that was already sent to the OS. Identical callback values with no
observed query clear in between are indistinguishable.
