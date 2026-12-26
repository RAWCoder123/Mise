# Invite link resolution recovery

## Result

Native owner-invitation startup now distinguishes a transient initial-link lookup failure from a resolved missing or invalid link. A lookup failure shows localized danger copy with Retry and the existing return-to-sign-in action. Retry immediately returns to the loading state and starts a newly authoritative lookup that can settle as ready, missing, or failed.

The callback destination check remains credential-blind and accepts only `mise://accept-invite` plus its query or fragment forms. The existing strict callback parser, password validation, Supabase session establishment, password update, membership routing, and invitation-acceptance transaction were not changed.

## Security and telemetry

- Initial-link lookup failures call `captureMiseError` with only the fixed context `{ flow: "accept_invite", operation: "resolve_initial_callback" }`. Callback URLs, fragments, query values, tokens, and credentials are not added to telemetry.
- Automatic PostHog app-lifecycle capture is disabled with `captureAppLifecycleEvents: false`. This prevents the SDK from automatically capturing cold-start lifecycle context that could contain an invite URL or token.
- The PostHog initialization option has focused regression coverage.
- The destination predicate checks only the exact route shape and does not parse or return credentials.

## Race authority

Every `Linking.getInitialURL()` attempt captures a monotonically increasing request generation. Success or rejection may settle only when that generation is still current and no callback has already been consumed.

A valid live URL event increments the generation before storing the callback and marks the callback consumed. Either condition independently prevents an older initial lookup from replacing the live callback, changing the ready state, or emitting stale failure telemetry. Unmount cleanup also increments the generation so late settlements cannot update an unmounted screen. Retry starts a new generation and re-enters `resolving`.

A successfully resolved absent or non-invite initial URL still enters `missing` and retains the existing invalid-link presentation. Lookup rejection alone enters `failed`; it is not misrepresented as an invalid or expired invitation.

## Localization and accessibility

The transient-failure subtitle, title, body, and retry accessibility label are present in English, Spanish, and Simplified Chinese. Each locale describes an inability to check the link and offers Retry without claiming the invitation is invalid or expired. Retry accessibility labels include the locale's visible Retry text. The existing return-to-sign-in action remains available below Retry.

## Verification

Fresh Task 3 verification:

| Command | Exit | Exact result |
| --- | ---: | --- |
| `npm run security:backend` | 0 | Backend security checks passed; its nested static security checks also passed. |
| `npm run security:static` | 0 | Static security checks passed. |
| `npm run design:static` | 0 | Static design checks passed. |
| `node --test --import tsx tests/accountAuth.test.ts tests/inviteOnlyAdmission.test.ts tests/localization.test.ts` | 0 | 25 passed, 0 failed, 0 cancelled, 0 skipped. |
| `npm test` | 1 | 691 tests: 684 passed, 0 failed, 7 cancelled, 0 skipped. |
| `npm test` (single diagnostic rerun) | 1 | 691 tests: 684 passed, 0 failed, 7 cancelled, 0 skipped. |
| `npm run qa:routes` | 0 | 20 of 20 routes returned HTTP 200; 0 route failures. |
| `npm run qa:mobile-layout` | 0 | 27 of 27 routes completed at 390x844 with `overflowX=0`; 0 route failures. |
| `git diff --check main...HEAD` | 0 | No whitespace errors. |

The full suite did not pass: both runs reproduced the known seven-test `cancelledByParent` timer cancellation. No test failed, but cancelled tests are not counted as passing. The existing timer-cancellation work is owned elsewhere and was not changed in this cycle.

Task 2 review verification recorded before this final pass also covered the extracted race-authority helper, telemetry initialization, localization, and UI source contracts: 29 passed, 0 failed, 0 cancelled, 0 skipped. TypeScript previously completed with exit 0 via `npm run typecheck`.

## Final diff review

- No URL, fragment, query credential, or token is included in explicit telemetry context; automatic PostHog lifecycle capture is disabled.
- Stale lookup success and failure cannot replace a live valid callback or emit stale failure telemetry.
- A resolved missing URL preserves the existing invalid-link state.
- Retry re-enters loading and can settle as ready, missing, or failed.
- The strict callback parser and invitation-acceptance/Supabase semantics are unchanged.
- English, Spanish, and Simplified Chinese contain the new messages.
- No package or lockfile change is present.

## Limitations

- No physical-device or TestFlight invite flow was performed.
- No iOS VoiceOver or Dynamic Type proof was performed.
- No external PostHog historical-event purge was attempted.
- No invite-session revocation was attempted.
