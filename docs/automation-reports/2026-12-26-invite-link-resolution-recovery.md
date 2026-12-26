# Invite link resolution recovery

## Result

Native owner-invitation startup now distinguishes a transient initial-link lookup failure from a resolved missing or invalid link. A lookup failure shows localized danger copy with Retry and the existing return-to-sign-in action. Retry immediately returns to the loading state and starts a newly authoritative lookup that can settle as ready, missing, or failed.

The callback destination check remains credential-blind and accepts only `mise://accept-invite` plus its query or fragment forms. The existing strict callback parser, password validation, Supabase session establishment, password update, membership routing, and invitation-acceptance transaction were not changed.

## Security and telemetry

- Initial-link lookup failures call `captureMiseError` with only the fixed context `{ flow: "accept_invite", operation: "resolve_initial_callback" }`. Callback URLs, fragments, query values, tokens, and credentials are not added to telemetry.
- `package-lock.json` on `main` pins `posthog-react-native` **4.60.0**; this verification environment resolved **4.90.1** because dependencies were installed with `npm install --package-lock=false`. Both versions enable automatic app-lifecycle capture by default and send an `Application Opened` event that includes the raw initial URL. Builds produced from prior `main` with PostHog configured would therefore have emitted cold-start invite URL fragments or tokens on app open. Client installs built from those releases continue that behavior until users receive an update containing this branch's initialization change. Historical PostHog review and purge must not be limited to 4.90.1 builds.
- This branch sets `captureAppLifecycleEvents: false` in PostHog initialization so newly built clients stop automatic lifecycle capture that could carry invite URLs or tokens. The PostHog initialization option has focused regression coverage in source.
- The destination predicate checks only the exact route shape and does not parse or return credentials.
- **Open security follow-ups (not attempted in this run):** review and purge of historical PostHog events that may contain invite URLs or tokens, and revocation of invite sessions affected by prior exposure. These steps are external and/or destructive and require explicit authorization beyond this documentation pass.

## Race authority

Every `Linking.getInitialURL()` attempt captures a monotonically increasing request generation. Success or rejection may settle only when that generation is still current and no callback has already been consumed.

A valid live URL event increments the generation before storing the callback and marks the callback consumed. Either condition independently prevents an older initial lookup from replacing the live callback, changing the ready state, or emitting stale failure telemetry. Unmount cleanup also increments the generation so late settlements cannot update an unmounted screen. Retry starts a new generation and re-enters `resolving`.

Source contracts in `tests/inviteOnlyAdmission.test.ts` pin the failed Retry path, consumed-callback early return, and use of the settlement guard; the extracted pure race-authority helper has behavioral coverage for stale/consumed authority. The live URL listener and unmount generation invalidation are code-reviewed but not directly behavior-tested or covered by a mounted-screen integration test.

A successfully resolved absent or non-invite initial URL still enters `missing` and retains the existing invalid-link presentation. Lookup rejection alone enters `failed`; it is not misrepresented as an invalid or expired invitation.

The strict callback parser alone may still normalize slash variants of the invite path that the screen's credential-blind destination predicate rejects; parser normalization and destination acceptance remain intentionally distinct boundaries and were not changed in this cycle.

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
| `git diff --check main...HEAD` | 0 | No whitespace errors on the branch diff relative to `main`. |

The full suite did not pass: both runs reproduced the known seven-test `cancelledByParent` timer cancellation, all seven in `tests/recalculationCycles.test.ts`. No test failed, but cancelled tests are not counted as passing. Existing remediation is tracked in PR #1183; that work was not changed in this cycle.

Task 2 review verification recorded before this final pass also covered the extracted race-authority helper, telemetry initialization, localization, and UI source contracts: 29 passed, 0 failed, 0 cancelled, 0 skipped. TypeScript previously completed with exit 0 via `npm run typecheck`.

## Final diff review

- No URL, fragment, query credential, or token is included in explicit telemetry context; new builds disable automatic PostHog lifecycle capture while prior installed builds may still emit `Application Opened` with raw initial URLs until updated.
- Stale lookup success and failure cannot replace a live valid callback or emit stale failure telemetry.
- A resolved missing URL preserves the existing invalid-link state.
- Retry re-enters loading and can settle as ready, missing, or failed.
- The strict callback parser and invitation-acceptance/Supabase semantics are unchanged; slash-variant normalization in the parser does not widen the destination predicate.
- English, Spanish, and Simplified Chinese contain the new messages.
- No package or lockfile change is present.

## Limitations

- No physical-device or TestFlight invite flow was performed.
- No iOS VoiceOver or Dynamic Type proof was performed.
- No historical PostHog event review or purge was attempted; this remains an open security follow-up requiring external access and authorization.
- No affected invite-session revocation was attempted; this remains an open security follow-up requiring external access and authorization.