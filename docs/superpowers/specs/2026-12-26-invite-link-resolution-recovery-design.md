# Invite Link Resolution Recovery Design

## Problem

`app/(auth)/accept-invite.tsx` currently treats every
`Linking.getInitialURL()` rejection as a completed lookup with no invitation.
The screen then tells an invited owner that the link is unavailable, even when
the native deep-link bridge failed transiently. The state is not recoverable
without leaving the flow.

## Considered approaches

1. **Show Retry for every missing callback.** This is the smallest change, but
   it conflates a completed lookup with a failed lookup and weakens the
   truthful invalid-link state.
2. **Track lookup failure separately in the screen (selected).** Keep the
   existing strict callback parser and exact destination check, add explicit
   `resolving`, `missing`, `failed`, and `ready` presentation states, and retry
   only failures. This is narrow, preserves current authority boundaries, and
   gives the user a truthful recovery path.
3. **Create a general deep-link coordinator.** This could serve future OAuth
   flows, but would expand scope into an already-owned callback area and add an
   abstraction without a second current consumer.

## Design

Move the exact, credential-blind Mise invite destination predicate into
`services/domain/accountAuth.ts` and cover its accepted and rejected URL shapes.
The screen will use that predicate before retaining a callback URL.

Replace the `callbackResolved` boolean with an explicit resolution state. Each
initial lookup receives a monotonically increasing request generation. A valid
live URL event invalidates an older lookup so a late rejection cannot replace a
valid callback with an error. Unmounting invalidates the current generation.

The presentation states are:

- `resolving`: existing loading screen.
- `missing`: existing warning that the invitation link is unavailable.
- `failed`: danger notice explaining that Mise could not check the link, with
  an accessible Retry action and the existing Back to sign in action.
- `ready`: existing password form.

Lookup failures are sent to telemetry with only fixed flow and operation
metadata. Invitation URLs and credentials are never added to telemetry.

## Localization and accessibility

Add failure subtitle, title, body, and retry accessibility copy in English,
Spanish, and Simplified Chinese. Reuse `common.retry` for the visible action.
`StatusNotice` supplies an assertive live region for the danger state and the
action retains the shared minimum touch target.

## Verification

Use TDD:

1. Add domain tests for the exact destination predicate.
2. Add source-contract tests that require distinct failed state, telemetry,
   request-generation invalidation, localized danger presentation, and Retry
   wiring.
3. Observe the focused tests fail before implementation.
4. Implement the minimum screen, domain, and catalog changes.
5. Run focused tests, typecheck, security/design checks, the full test suite,
   route smoke, and mobile-layout smoke.

No Supabase schema, invitation credential parsing, password acceptance, tenant
authority, or external provider behavior changes.
