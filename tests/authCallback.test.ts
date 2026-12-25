import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const callbackScreen = readFileSync("app/auth/callback.tsx", "utf8");
const authOAuth = readFileSync("lib/authOAuth.ts", "utf8");
const expectedRedirectUrl = "mise://auth/callback";

test("OAuth callback orchestration accepts only the exact configured destination", async () => {
  const { completeOAuthCallback } = await import("../services/application/authCallback");
  const session = { userId: "operator-1" };
  let receivedUrl: string | null = null;

  const result = await completeOAuthCallback({
    getCallbackUrl: async () => "mise://auth/callback?code=verified",
    expectedRedirectUrl,
    createSession: async (url) => {
      receivedUrl = url;
      return session;
    }
  });

  assert.equal(result, session);
  assert.equal(receivedUrl, "mise://auth/callback?code=verified");

  for (const callbackUrl of [
    null,
    "https://evil.example/auth/callback?code=stolen",
    "mise://auth/nested/auth/callback?code=wrong-path",
    "mise://auth/callback.evil?code=wrong-path"
  ]) {
    let createCalls = 0;
    await assert.rejects(
      completeOAuthCallback({
        getCallbackUrl: async () => callbackUrl,
        expectedRedirectUrl,
        createSession: async () => {
          createCalls += 1;
          return session;
        }
      }),
      {
        name: "Error",
        message: "OAuth callback URL is missing or invalid."
      }
    );
    assert.equal(createCalls, 0);
  }
});

test("OAuth callback orchestration rejects a completed exchange without a session", async () => {
  const { completeOAuthCallback } = await import("../services/application/authCallback");

  await assert.rejects(
    completeOAuthCallback({
      getCallbackUrl: async () => "mise://auth/callback?code=verified",
      expectedRedirectUrl,
      createSession: async () => null
    }),
    {
      name: "Error",
      message: "OAuth callback did not establish a session."
    }
  );
});

test("OAuth callback orchestration bounds URL resolution and session exchange", async () => {
  const { completeOAuthCallback } = await import("../services/application/authCallback");
  const never = new Promise<never>(() => undefined);
  const expectedTimeout = {
    name: "Error",
    message: "OAuth callback timed out before a session was established."
  };

  await assert.rejects(
    completeOAuthCallback({
      getCallbackUrl: async () => never,
      expectedRedirectUrl,
      createSession: async () => ({ userId: "unreachable" }),
      timeoutMs: 5
    }),
    expectedTimeout
  );
  await assert.rejects(
    completeOAuthCallback({
      getCallbackUrl: async () => "mise://auth/callback?code=verified",
      expectedRedirectUrl,
      createSession: async () => never,
      timeoutMs: 5
    }),
    expectedTimeout
  );
});

test("OAuth callback screen gates navigation on completion and exposes a retry", () => {
  assert.match(
    callbackScreen,
    /completeOAuthCallback\(\{[\s\S]*expectedRedirectUrl: getAuthRedirectTo\(\),[\s\S]*createSession: createSessionFromUrl/,
    "the screen must use the bounded exact-destination callback contract"
  );
  assert.match(
    callbackScreen,
    /setCallbackState\("complete"\)/,
    "successful callback completion must be explicit"
  );
  assert.match(
    callbackScreen,
    /if \(callbackState !== "complete" \|\| !ready\) return;/,
    "existing session state must not navigate before callback validation completes"
  );
  assert.match(
    callbackScreen,
    /<StatusNotice[\s\S]*tone="danger"[\s\S]*title=\{t\("login\.error\.oauth"\)\}[\s\S]*actionLabel=\{t\("common\.retry"\)\}[\s\S]*actionAccessibilityLabel=\{t\("common\.retry"\)\}[\s\S]*onAction=\{\(\) => router\.replace\("\/login"\)\}/,
    "the callback must keep a localized, accessible error and retry action visible"
  );
  assert.doesNotMatch(
    callbackScreen,
    /if \(error\) \{\s*router\.replace\("\/login"\);\s*\}/,
    "the session-ready effect must not hide the callback error before the operator can retry"
  );
});

test("OAuth provider errors are parsed before an existing session can short-circuit them", () => {
  assert.ok(
    authOAuth.indexOf("QueryParams.getQueryParams(url)") < authOAuth.indexOf("supabase.auth.getSession()"),
    "provider callback errors and credential shape must be inspected before existing-session fallback"
  );
  assert.match(authOAuth, /if \(errorCode\) \{\s*throw new Error\(errorCode\);\s*\}/);
});
