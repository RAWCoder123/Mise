# OAuth callback fail-closed recovery

## Scope and baseline

- Baseline: `origin/main` at `78da7376a2571267f2741a8da49e36834f62dd90`.
- Owned paths: `app/auth/callback.tsx`, one focused regression test, and this report.
- Explicitly excluded: invite acceptance, session-context callback consumption, provider setup, database policy, Gmail/Square OAuth, and the maintenance areas assigned to other open branches.
- Overlap check: no open pull request with `callback` in its title and no remote branch dedicated to the app auth-callback screen.

## Problem and root cause

`createSessionFromUrl` truthfully returns `null` when an OAuth callback contains neither a PKCE code nor a complete implicit-token pair. The callback screen ignored that nullable result. It also skipped the exchange entirely when the URL was missing or did not match the Mise callback route, without setting an error.

With no authenticated user or restaurant, the navigation effect then had no destination and the screen continued to render its loading state indefinitely. The existing error branch also redirected straight to login as soon as session hydration was ready, so operators could miss the explanation and had no explicit retry control on the failed callback screen.

## Design choice

1. **Selected — validate the callback and nullable session at the screen boundary.** Require a matching callback URL, require a non-null session result, retain the existing localized OAuth error, and render it through the shared danger notice with a retry action that returns to login. This is the narrowest change because the defect is one caller misreading an existing nullable contract.
2. **Change `createSessionFromUrl` to throw on `null`.** This would centralize the invariant, but it would also change native provider sign-in and session-context deep-link behavior that are outside this cycle.
3. **Add a callback timeout.** This would eventually escape the spinner but would preserve both deterministic silent-success paths and introduce arbitrary latency.

The unattended maintenance authorization approves option 1 as the smallest low-risk approach consistent with existing `StatusNotice` and localized retry patterns.

## TDD and implementation plan

1. Add a focused source-contract regression that requires URL validation, explicit rejection of a null session, a persistent danger notice, and a localized retry action.
2. Run only that test and observe it fail on the missing null-session guard.
3. Implement the screen-local checks and replace the transient custom error box with `StatusNotice`.
4. Re-run the focused test, then typecheck, full tests, static security/design checks, and `git diff --check`.
5. Perform an independent read-only review for auth semantics, races, error/loading/retry behavior, accessibility/localization, overlap, and test strength before finalizing this report.
