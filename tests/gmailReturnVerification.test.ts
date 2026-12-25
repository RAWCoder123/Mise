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
    result: "connection_failed",
    loadState: "loading",
    connectionStatus: "connected"
  }), "failed");
  assert.equal(resolveGmailReturnVerification({
    result: "connection_failed",
    loadState: "error",
    connectionStatus: "connected"
  }), "failed");
  assert.equal(resolveGmailReturnVerification({
    result: undefined,
    loadState: "ready",
    connectionStatus: "connected"
  }), "none");
});
