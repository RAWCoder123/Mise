# OAuth callback fail-closed recovery

## Scope and baseline

- Baseline: `origin/main` at `78da73769b8afee641d9754f11665589df363814`.
- Owned paths: `app/auth/callback.tsx`, `lib/authOAuth.ts`, `services/application/authCallback.ts`, `services/domain/authCallback.ts`, `tests/authCallback.test.ts`, and this report.
- Explicitly excluded: invite acceptance, session-context changes, provider setup, database policy, Gmail/Square OAuth, and the maintenance areas assigned to other open branches.
- Overlap check: no open pull request with `callback` in its title and no remote branch dedicated to the app auth-callback screen.

## Problem and root cause

`createSessionFromUrl` can truthfully return `null` when no session is available. The callback screen ignored that nullable result and skipped the exchange entirely when the URL was missing or did not match the callback route, without setting an error. The old route check also accepted lookalike origins and nested paths, while provider error parameters were read only after an existing-session shortcut.

With no authenticated user or restaurant, the navigation effect had no destination and the screen continued to render its loading state. Existing session state could also navigate away before callback validation completed. The error branch redirected straight to login, so operators could miss the explanation and had no explicit retry control.

## Design choice

1. **Selected — a narrow callback orchestration boundary.** Validate the exact configured scheme/origin/path, provider error and credential shape, nullable session result, and navigation order. Share duplicate exchanges through a single-flight coordinator, keep the side-effecting Supabase exchange atomic, and render a localized danger notice with a retry to login.
2. **Screen-only checks.** This was the initial minimum, but independent review showed it could not behaviorally test exact destinations, duplicate consumers, provider error precedence, or exchange races.
3. **Apply a deadline to the entire exchange.** This would escape a stalled network call but cannot cancel Supabase's session mutation; a late OAuth completion could overwrite a newer password session. Only read-only callback URL acquisition is bounded.

The final option 1 remains limited to the callback contract and existing auth helper. It does not change session context, tenant data, provider configuration, or database policy.

## Implementation

- `services/domain/authCallback.ts` compares the callback against the exact configured redirect destination and rejects provider errors, mixed credentials, and incomplete credentials with stable messages.
- `services/application/authCallback.ts` bounds only callback URL acquisition, requires a non-null session, shares identical concurrent exchanges, rejects a different overlapping exchange, and never abandons a side-effecting session mutation behind a retry deadline.
- `lib/authOAuth.ts` parses callback errors before existing-session fallback and routes all exchanges through the single-flight coordinator.
- `app/auth/callback.tsx` waits for successful completion before routing through `/`, keeps failures visible in the shared accessible danger notice, and exposes the localized retry action.
- `tests/authCallback.test.ts` behaviorally covers exact destinations, nullable sessions, URL timeout, atomic delayed exchange, provider error/credential shape, and single-flight behavior. Source-contract assertions pin the React Native screen wiring that the Node test environment cannot render.

## RED evidence

All RED runs exited `1` and failed for the intended missing behavior:

- Initial screen regression: `0` passed / `1` failed; exact assertion message: `the callback must fail closed instead of skipping a missing or wrong URL`.
- Testable orchestration boundary: `0` passed / `1` failed; `ERR_MODULE_NOT_FOUND` for `services/application/authCallback`.
- Provider-parameter and single-flight regressions: `0` passed / `2` failed; `assertOAuthCallbackParams is not a function` and `AuthCallbackExchangeCoordinator is not a constructor`.
- Late-exchange race regression: `0` passed / `1` failed; expected `pending`, received `rejected`, proving the prior deadline abandoned the side-effecting exchange.

## GREEN and final verification

- Focused callback suite: `8` passed / `0` failed / `0` cancelled.
- `npm run typecheck`: passed.
- Final `npm test`: `691` passed / `0` failed / `0` cancelled / `0` skipped.
- An earlier full-suite run before review fixes completed with `677` passed / `0` failed / `7` cancelled out of `684`; those cancellations were not counted as passing. The final run above was clean.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `git diff --check`: passed.
- Dependencies were restored with `npm install --package-lock=false`; no lockfile or dependency change is included.

## Independent review

The first read-only review found four Important issues: existing-session navigation bypass, permissive destination matching, unsafe/unbounded loading behavior, and source-only tests. Follow-up review found duplicate callback consumers and a late OAuth/password overwrite race caused by timing out a side-effecting exchange. All valid Critical/Important findings were fixed and re-reviewed.

Final review at code head `fa55abae4eaf6d911b9e21377fb499c6d55bf880`: no Critical or Important findings; verdict **Ready**. It confirmed exact destination checks, stable provider error handling, single-flight exchange behavior, localized accessible recovery, and no direct callback PR/branch overlap.

## Limitations

- Supabase exposes no cancellation signal for this exchange. Mise deliberately keeps the processing state until that side-effecting promise settles rather than showing a retry that could race a later login.
- A credential-free callback may reuse an existing session to support Supabase web `detectSessionInUrl` auto-detection.
- Screen navigation and notice wiring are source-contract tested; a rendered provider callback remains an end-to-end staging/device check.
