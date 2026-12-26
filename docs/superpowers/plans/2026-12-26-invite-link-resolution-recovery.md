# Invite Link Resolution Recovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep transient native invite-link lookup failures distinct from invalid links and give invited owners a safe, accessible retry.

**Architecture:** Keep credential parsing and invitation acceptance unchanged. Add one credential-blind domain predicate for the exact custom-scheme destination, then make the screen own a guarded four-state lookup lifecycle so a valid live URL event outranks stale async lookup results.

**Tech Stack:** React Native, Expo Linking, TypeScript, Node test runner, Mise i18n and UI primitives.

## Global Constraints

- Never put invitation URLs, fragments, query credentials, or tokens in telemetry.
- Only `mise://accept-invite`, its query form, and its fragment form are accepted as invite destinations.
- Preserve the existing strict callback parser and invitation acceptance transaction.
- Keep all user-visible copy in English, Spanish, and Simplified Chinese.
- Use a failing test before every production behavior change.

---

### Task 1: Pin exact invite callback destinations

**Files:**
- Modify: `tests/accountAuth.test.ts`
- Modify: `services/domain/accountAuth.ts`

**Interfaces:**
- Produces: `isMiseInviteCallbackDestination(value: string): boolean`
- Consumes: a URL string without reading or returning credential values

- [ ] **Step 1: Write the failing domain test**

Add `isMiseInviteCallbackDestination` to the existing import and add:

```ts
test("owner invite destination checks accept only the exact Mise callback route", () => {
  assert.equal(isMiseInviteCallbackDestination("mise://accept-invite"), true);
  assert.equal(
    isMiseInviteCallbackDestination(
      "mise://accept-invite#access_token=secret&refresh_token=secret&type=invite"
    ),
    true
  );
  assert.equal(isMiseInviteCallbackDestination("mise://accept-invite?type=invite"), true);
  assert.equal(isMiseInviteCallbackDestination("mise://accept-invited"), false);
  assert.equal(isMiseInviteCallbackDestination("mise://accept-invite/extra"), false);
  assert.equal(isMiseInviteCallbackDestination("https://example.com/accept-invite"), false);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run:

```bash
node --test --import tsx tests/accountAuth.test.ts
```

Expected: FAIL because `isMiseInviteCallbackDestination` is not exported.

- [ ] **Step 3: Implement the minimum predicate**

Add to `services/domain/accountAuth.ts`:

```ts
/** Checks only the custom-scheme destination and never reads callback credentials. */
export function isMiseInviteCallbackDestination(value: string): boolean {
  return (
    value === "mise://accept-invite" ||
    value.startsWith("mise://accept-invite#") ||
    value.startsWith("mise://accept-invite?")
  );
}
```

- [ ] **Step 4: Run the focused test and verify GREEN**

Run the command from Step 2.

Expected: all `accountAuth` tests pass.

### Task 2: Make native callback lookup failures retryable

**Files:**
- Modify: `tests/inviteOnlyAdmission.test.ts`
- Modify: `app/(auth)/accept-invite.tsx`
- Modify: `i18n/catalog.ts`

**Interfaces:**
- Consumes: `isMiseInviteCallbackDestination(value: string): boolean`
- Produces: screen states `"resolving" | "missing" | "failed" | "ready"`
- Produces: fixed telemetry metadata `{ flow: "accept_invite", operation: "resolve_initial_callback" }`

- [ ] **Step 1: Write the failing UI/source-contract test**

Read `app/(auth)/accept-invite.tsx` into `inviteAcceptance` and add a test that
requires:

```ts
assert.match(inviteAcceptance, /type InviteCallbackResolution = "resolving" \| "missing" \| "failed" \| "ready"/);
assert.match(inviteAcceptance, /callbackResolutionRequestRef/);
assert.match(inviteAcceptance, /setCallbackResolution\("failed"\)/);
assert.match(inviteAcceptance, /operation: "resolve_initial_callback"/);
assert.match(inviteAcceptance, /invite\.resolution\.errorTitle/);
assert.match(inviteAcceptance, /actionLabel=\{t\("common\.retry"\)\}/);
assert.match(inviteAcceptance, /onAction=\{\(\) => void resolveInitialCallback\(\)\}/);
assert.match(catalog, /"invite\.resolution\.retryAccessibility"/);
```

- [ ] **Step 2: Run the focused tests and verify RED**

Run:

```bash
node --test --import tsx tests/accountAuth.test.ts tests/inviteOnlyAdmission.test.ts
```

Expected: the invite-resolution source-contract test fails because the explicit
failed state and retry presentation do not exist.

- [ ] **Step 3: Implement guarded resolution**

In `app/(auth)/accept-invite.tsx`:

- import `useCallback`;
- import `isMiseInviteCallbackDestination`;
- replace `callbackResolved` with `callbackResolution`;
- guard each `Linking.getInitialURL()` call by a request-generation ref;
- invalidate the generation when a valid live URL event arrives and on unmount;
- capture current lookup failures with fixed metadata only;
- render loading for `resolving`, the existing invalid state for `missing`,
  the localized danger/retry state for `failed`, and the password form for
  `ready`.

The failure notice must use:

```tsx
<StatusNotice
  tone="danger"
  title={t("invite.resolution.errorTitle")}
  message={t("invite.resolution.errorBody")}
  actionLabel={t("common.retry")}
  actionAccessibilityLabel={t("invite.resolution.retryAccessibility")}
  onAction={() => void resolveInitialCallback()}
/>
```

- [ ] **Step 4: Add all localized strings**

Add these keys to every catalog:

```text
invite.resolution.errorSubtitle
invite.resolution.errorTitle
invite.resolution.errorBody
invite.resolution.retryAccessibility
```

The copy must state that Mise could not check the invitation link, not that the
link is invalid or expired.

- [ ] **Step 5: Run focused tests and typecheck**

Run:

```bash
node --test --import tsx tests/accountAuth.test.ts tests/inviteOnlyAdmission.test.ts tests/localization.test.ts
npm run typecheck
```

Expected: all focused tests pass and TypeScript reports no errors.

### Task 3: Verify and document the completed cycle

**Files:**
- Create: `docs/automation-reports/2026-12-26-invite-link-resolution-recovery.md`

**Interfaces:**
- Consumes: final branch diff and exact verification results
- Produces: a truthful automation report with limitations

- [ ] **Step 1: Run static and focused verification**

```bash
npm run security:backend
npm run security:static
npm run design:static
node --test --import tsx tests/accountAuth.test.ts tests/inviteOnlyAdmission.test.ts tests/localization.test.ts
```

- [ ] **Step 2: Run the full and route verification**

```bash
npm test
npm run qa:routes
npm run qa:mobile-layout
```

Record pass, fail, skip, and cancellation counts exactly. Never describe a
cancelled test as passing.

- [ ] **Step 3: Review the final diff**

Confirm:

- no URL or credential reaches telemetry;
- stale lookup failures cannot replace a live valid callback;
- a resolved missing URL still shows the existing invalid-link state;
- Retry re-enters loading and can reach ready or missing;
- no Supabase or invitation-acceptance semantics changed.

- [ ] **Step 4: Write the report**

Document implemented behavior, exact commands/results, unchanged authority
boundaries, and the remaining limitation that native deep-link behavior still
needs physical-device or TestFlight verification.

- [ ] **Step 5: Commit and push**

```bash
git add app/'(auth)'/accept-invite.tsx services/domain/accountAuth.ts \
  i18n/catalog.ts tests/accountAuth.test.ts tests/inviteOnlyAdmission.test.ts \
  docs/automation-reports/2026-12-26-invite-link-resolution-recovery.md \
  docs/superpowers/plans/2026-12-26-invite-link-resolution-recovery.md
git commit -m "fix: recover invite link resolution failures"
git push -u origin cursor/mise-invite-link-resolution-retry
```
