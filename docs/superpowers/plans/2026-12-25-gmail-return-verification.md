# Gmail Return Verification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Gmail OAuth return success depend on a fresh, tenant-scoped backend connection read while preserving PR #163's fail-closed unavailable and retry experience.

**Architecture:** Add one pure presentation decision that maps the OAuth return, hub load state, and authoritative connection status to a verification state. The settings route will process each return value once, invalidate retained authority for a claimed success, reload the active restaurant, and derive user-facing notices from the decision without changing OAuth, database, or send behavior.

**Tech Stack:** Expo Router, React Native, TypeScript, Supabase repository boundary, Node test runner.

## Global Constraints

- Keep Gmail credentials and provider payloads server-side.
- Do not change OAuth scopes, callback functions, send behavior, or database schema.
- Keep demo mode explicit.
- Keep connect and disconnect unavailable until the restaurant-scoped hub is ready.
- Do not retry side-effecting Gmail operations automatically.
- Reject late or cross-restaurant responses through the existing request-generation guards.

## File Structure

- Create `services/presentation/gmailReturnVerification.ts`: pure OAuth-return verification state.
- Create `tests/gmailReturnVerification.test.ts`: behavioral matrix for the pure decision.
- Modify `services/application/orders.ts`: validate the restaurant identifier before the connection repository read.
- Modify `app/settings/gmail.tsx`: process the query once, require a fresh read for claimed success, and render truthful notices.
- Modify `i18n/catalog.ts`: add verification copy in English, Spanish, and Simplified Chinese.
- Modify `tests/gmailClient.test.ts` and `tests/clientTenantSafety.test.ts`: pin orchestration and tenant-safety boundaries.
- Update `docs/automation-reports/2026-08-25-gmail-soft-refresh-fail-closed.md`: record the completed extension and verification.

---

### Task 1: Pure verification decision and application boundary

**Files:**
- Create: `services/presentation/gmailReturnVerification.ts`
- Create: `tests/gmailReturnVerification.test.ts`
- Modify: `services/application/orders.ts:257-259`
- Modify: `tests/gmailClient.test.ts`

**Interfaces:**
- Consumes: `RestaurantScopedHubLoadState` and `RestaurantEmailConnection["status"]`.
- Produces: `resolveGmailReturnVerification(input): GmailReturnVerificationState`.
- Produces: `fetchEmailConnectionState(restaurantId)` with `requireWorkflowId` validation before repository access.

- [ ] **Step 1: Write the failing behavioral tests**

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { resolveGmailReturnVerification } from "../services/presentation/gmailReturnVerification";

test("Gmail connected returns stay verifying until a fresh authoritative load", () => {
  assert.equal(resolveGmailReturnVerification({
    result: "connected",
    loadState: "loading",
    connectionStatus: "connected"
  }), "verifying");
  assert.equal(resolveGmailReturnVerification({
    result: "connected",
    loadState: "error",
    connectionStatus: "connected"
  }), "load_error");
});

test("Gmail connected returns require an authoritative connected status", () => {
  assert.equal(resolveGmailReturnVerification({
    result: "connected",
    loadState: "ready",
    connectionStatus: "connected"
  }), "connected");
  for (const connectionStatus of [null, "not_connected", "needs_reauth", "restricted"] as const) {
    assert.equal(resolveGmailReturnVerification({
      result: "connected",
      loadState: "ready",
      connectionStatus
    }), "failed");
  }
});

test("Gmail failed and absent returns never claim success", () => {
  assert.equal(resolveGmailReturnVerification({
    result: "connection_failed",
    loadState: "ready",
    connectionStatus: "connected"
  }), "failed");
  assert.equal(resolveGmailReturnVerification({
    result: undefined,
    loadState: "ready",
    connectionStatus: "connected"
  }), "none");
});
```

- [ ] **Step 2: Run the focused test and observe RED**

Run: `node --test --import tsx tests/gmailReturnVerification.test.ts`

Expected: FAIL because `services/presentation/gmailReturnVerification.ts` does not exist.

- [ ] **Step 3: Implement the pure decision**

```ts
import type { RestaurantEmailConnection } from "../../types/mise";
import type { RestaurantScopedHubLoadState } from "./hubLoadState";

export type GmailReturnResult = "connected" | "connection_failed" | undefined;
export type GmailReturnVerificationState =
  | "none"
  | "verifying"
  | "connected"
  | "failed"
  | "load_error";

export function resolveGmailReturnVerification(input: {
  result: GmailReturnResult;
  loadState: RestaurantScopedHubLoadState;
  connectionStatus: RestaurantEmailConnection["status"] | null;
}): GmailReturnVerificationState {
  if (!input.result) return "none";
  if (input.result === "connection_failed") return "failed";
  if (input.loadState === "error") return "load_error";
  if (input.loadState !== "ready") return "verifying";
  return input.connectionStatus === "connected" ? "connected" : "failed";
}
```

Change the application read to:

```ts
export async function fetchEmailConnectionState(restaurantId: string) {
  return repository.fetchEmailConnectionState(requireWorkflowId(restaurantId, "restaurant"));
}
```

Add a source assertion in `tests/gmailClient.test.ts` for the validated repository call.

- [ ] **Step 4: Run focused tests and observe GREEN**

Run: `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts`

Expected: all selected tests pass with zero failures and zero cancellations.

- [ ] **Step 5: Commit the pure boundary**

```bash
git add services/presentation/gmailReturnVerification.ts services/application/orders.ts tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts
git commit -m "fix: verify Gmail return against backend state"
```

### Task 2: Tenant-safe settings orchestration and localized UI

**Files:**
- Modify: `app/settings/gmail.tsx`
- Modify: `i18n/catalog.ts`
- Modify: `tests/gmailClient.test.ts`
- Modify: `tests/clientTenantSafety.test.ts`

**Interfaces:**
- Consumes: `resolveGmailReturnVerification`.
- Produces: one-time query processing, fresh authority invalidation, truthful verification notices, and retry continuation after read failure.

- [ ] **Step 1: Add failing source-contract assertions**

Pin all of these in the existing tests:

```ts
assert.match(settings, /processedGmailReturnRef/);
assert.match(settings, /setLoadedRestaurantId\(null\)/);
assert.match(settings, /resolveGmailReturnVerification/);
assert.match(settings, /settings\.gmail\.verifying\.title/);
assert.match(settings, /settings\.gmail\.connected\.title/);
assert.match(settings, /settings\.gmail\.failed\.title/);
assert.match(settings, /gmailReturnVerification === "load_error"/);
```

Also assert that the restaurant-switch reset clears the pending return and that the existing `activeRestaurantIdRef` and request-generation checks remain present.

- [ ] **Step 2: Run the UI contract tests and observe RED**

Run: `node --test --import tsx tests/gmailClient.test.ts tests/clientTenantSafety.test.ts`

Expected: FAIL on the new orchestration and verification-copy assertions.

- [ ] **Step 3: Implement one-time, authoritative return handling**

In `app/settings/gmail.tsx`:

1. Import the pure decision and its return-result type.
2. Add `pendingGmailReturn` state and `processedGmailReturnRef`.
3. On restaurant reset, clear the pending return but retain the processed marker so a stale query is not replayed for another restaurant.
4. On `gmail=connected`, mark the query processed, clear prior notices, set the pending return, clear `loadedRestaurantId` to invalidate retained authority, and call `load(false)`.
5. On `gmail=connection_failed`, mark it processed, set the pending return, and refresh without invalidating an otherwise authoritative existing connection.
6. Derive `gmailReturnVerification` from the pending return, current hub load state, and visible connection status.
7. Map `verifying` to a neutral notice, `connected` to success, and `failed` to warning. After a terminal result is copied into `notice`, clear the pending return. Leave `load_error` pending so the existing Retry can complete verification.
8. Keep the hub-error Retry notice higher priority than return or action notices.

Add these catalog entries to the English locale:

```ts
"settings.gmail.verifying.title": "Verifying Gmail connection",
"settings.gmail.verifying.body": "Mise is checking the sender for this restaurant before confirming the connection."
```

Add these entries to the Spanish locale:

```ts
"settings.gmail.verifying.title": "Verificando la conexión de Gmail",
"settings.gmail.verifying.body": "Mise está comprobando el remitente de este restaurante antes de confirmar la conexión."
```

Add these entries to the Simplified Chinese locale:

```ts
"settings.gmail.verifying.title": "正在验证 Gmail 连接",
"settings.gmail.verifying.body": "Mise 正在检查此餐厅的发件人，然后再确认连接。"
```

- [ ] **Step 4: Run the focused suite and observe GREEN**

Run: `node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts`

Expected: all selected tests pass with zero failures and zero cancellations.

- [ ] **Step 5: Commit the UI behavior**

```bash
git add app/settings/gmail.tsx i18n/catalog.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts
git commit -m "fix: show Gmail success only after verification"
```

### Task 3: Full verification, report, and draft update

**Files:**
- Modify: `docs/automation-reports/2026-08-25-gmail-soft-refresh-fail-closed.md`

**Interfaces:**
- Consumes: the completed implementation and test results.
- Produces: an auditable report and refreshed draft branch.

- [ ] **Step 1: Run proportional verification**

Run each command and record exact outcomes:

```bash
npm run typecheck
npm run security:backend
npm run security:static
npm run design:static
node --test --import tsx tests/gmailReturnVerification.test.ts tests/gmailClient.test.ts tests/clientTenantSafety.test.ts tests/hubLoadState.test.ts
npm run qa:routes
npm run qa:mobile-layout
npm test
git diff --check
```

Expected: commands pass. If the full suite reports cancellations, record them as cancellations rather than passes and investigate whether this change caused them.

- [ ] **Step 2: Update the automation report**

Add the current baseline, authoritative-return behavior, exact commands and counts, remaining limitations, and the final commit identifiers. Do not claim hosted OAuth or a physical-device flow was exercised unless it was.

- [ ] **Step 3: Commit the report**

```bash
git add docs/automation-reports/2026-08-25-gmail-soft-refresh-fail-closed.md
git commit -m "docs: record Gmail return verification"
```

- [ ] **Step 4: Obtain independent review**

Ask a read-only reviewer to inspect the branch diff against `origin/main` for tenant races, false success, duplicate effects, accessibility, localization, and test gaps. Fix any Critical or Important finding and rerun affected checks.

- [ ] **Step 5: Push without force**

```bash
git push origin cursor/mise-gmail-soft-refresh-fail-closed
```

Expected: the remote draft branch advances normally; PR #163 remains open and unmerged.
