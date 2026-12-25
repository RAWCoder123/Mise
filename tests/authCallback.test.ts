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

test("OAuth callback orchestration bounds callback URL resolution", async () => {
  const { completeOAuthCallback } = await import("../services/application/authCallback");
  const never = new Promise<never>(() => undefined);
  const expectedTimeout = {
    name: "Error",
    message: "OAuth callback URL could not be resolved in time."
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
});

test("OAuth callback orchestration never abandons a side-effecting session exchange", async () => {
  const { completeOAuthCallback } = await import("../services/application/authCallback");
  let resolveSession!: (session: { userId: string }) => void;
  const sessionPromise = new Promise<{ userId: string }>((resolve) => {
    resolveSession = resolve;
  });
  const completion = completeOAuthCallback({
    getCallbackUrl: async () => "mise://auth/callback?code=verified",
    expectedRedirectUrl,
    createSession: async () => sessionPromise,
    timeoutMs: 5
  });
  const observed = completion.then(
    () => "resolved",
    () => "rejected"
  );
  const earlyState = await Promise.race([
    observed,
    new Promise<"pending">((resolve) => setTimeout(() => resolve("pending"), 15))
  ]);
  assert.equal(earlyState, "pending");

  resolveSession({ userId: "operator-1" });
  assert.deepEqual(await completion, { userId: "operator-1" });
});

test("OAuth callback parameters fail closed before existing-session fallback", async () => {
  const { assertOAuthCallbackParams } = await import("../services/domain/authCallback");

  for (const [params, errorCode] of [
    [{ error: "access_denied" }, null],
    [{ error_code: "provider_error" }, null],
    [{ error_description: "Provider rejected the request" }, null],
    [{}, "provider_error"]
  ] as const) {
    assert.throws(
      () => assertOAuthCallbackParams(params, errorCode),
      {
        name: "Error",
        message: "OAuth provider rejected the callback."
      }
    );
  }
  assert.throws(
    () => assertOAuthCallbackParams({ access_token: "access-only" }, null),
    {
      name: "Error",
      message: "OAuth callback credentials are incomplete."
    }
  );
  assert.throws(
    () =>
      assertOAuthCallbackParams(
        { code: "pkce-code", access_token: "access", refresh_token: "refresh" },
        null
      ),
    {
      name: "Error",
      message: "OAuth callback credentials are mixed."
    }
  );
  assert.doesNotThrow(() => assertOAuthCallbackParams({ code: "pkce-code" }, null));
  assert.doesNotThrow(() =>
    assertOAuthCallbackParams({ access_token: "access", refresh_token: "refresh" }, null)
  );
  assert.doesNotThrow(() => assertOAuthCallbackParams({}, null));
});

test("OAuth callback exchanges are single-flight and reject overlapping credentials", async () => {
  const { AuthCallbackExchangeCoordinator } = await import("../services/application/authCallback");
  const coordinator = new AuthCallbackExchangeCoordinator();
  let exchangeCalls = 0;
  let resolveExchange!: (session: { userId: string }) => void;
  const exchange = () => {
    exchangeCalls += 1;
    return new Promise<{ userId: string }>((resolve) => {
      resolveExchange = resolve;
    });
  };

  const first = coordinator.run("mise://auth/callback?code=first", exchange);
  const duplicate = coordinator.run("mise://auth/callback?code=first", exchange);
  assert.equal(first, duplicate);
  assert.equal(exchangeCalls, 1);
  await assert.rejects(
    coordinator.run("mise://auth/callback?code=second", exchange),
    {
      name: "Error",
      message: "Another OAuth callback is already in progress."
    }
  );

  resolveExchange({ userId: "operator-1" });
  assert.deepEqual(await first, { userId: "operator-1" });
  assert.deepEqual(await duplicate, { userId: "operator-1" });
  await Promise.resolve();

  const next = coordinator.run("mise://auth/callback?code=second", async () => {
    exchangeCalls += 1;
    return { userId: "operator-2" };
  });
  assert.deepEqual(await next, { userId: "operator-2" });
  assert.equal(exchangeCalls, 2);
});

test("OAuth callback screen navigates only after completion and exposes a retry", () => {
  assert.match(
    callbackScreen,
    /completeOAuthCallback\(\{[\s\S]*expectedRedirectUrl: getAuthRedirectTo\(\),[\s\S]*createSession: createSessionFromUrl/,
    "the screen must use the bounded exact-destination callback contract"
  );
  assert.match(
    callbackScreen,
    /await completeOAuthCallback\([\s\S]*if \(mounted\) router\.replace\("\/"\);/,
    "navigation must follow successful callback completion"
  );
  assert.doesNotMatch(callbackScreen, /useMiseSession/, "existing session state must not bypass callback validation");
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
  assert.match(authOAuth, /assertOAuthCallbackParams\(params, errorCode\)/);
  assert.match(authOAuth, /authCallbackExchangeCoordinator\.run\(url/);
});
