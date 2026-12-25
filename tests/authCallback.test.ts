import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const callbackScreen = readFileSync("app/auth/callback.tsx", "utf8");

test("OAuth callback rejects silent no-session outcomes and exposes a retry", () => {
  assert.match(
    callbackScreen,
    /if \(!url \|\| !isMiseAuthCallbackUrl\(url\)\) throw new Error\("OAuth callback URL is missing or invalid\."\);/,
    "the callback must fail closed instead of skipping a missing or wrong URL"
  );
  assert.match(
    callbackScreen,
    /const session = await createSessionFromUrl\(url\);\s*if \(!session\) throw new Error\("OAuth callback did not establish a session\."\);/,
    "the callback must reject the auth helper's nullable no-session result"
  );
  assert.match(
    callbackScreen,
    /<StatusNotice[\s\S]*tone="danger"[\s\S]*title=\{t\("login\.error\.oauth"\)\}[\s\S]*actionLabel=\{t\("common\.retry"\)\}[\s\S]*onAction=\{\(\) => router\.replace\("\/login"\)\}/,
    "the callback must keep a localized, accessible error and retry action visible"
  );
  assert.doesNotMatch(
    callbackScreen,
    /if \(error\) \{\s*router\.replace\("\/login"\);\s*\}/,
    "the session-ready effect must not hide the callback error before the operator can retry"
  );
});
