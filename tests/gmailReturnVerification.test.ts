import assert from "node:assert/strict";
import test from "node:test";

import {
  hasUnprocessedGmailReturn,
  isGmailActionCurrent,
  resolveGmailReturnVerification,
  retainGmailNoticeAfterLoad
} from "../services/presentation/gmailReturnVerification";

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

test("a verified Gmail success is dropped once a later accepted load is not connected", () => {
  const verified = { title: "Gmail connected", verifiedRestaurantId: "restaurant-a" };

  assert.equal(retainGmailNoticeAfterLoad(verified, {
    restaurantId: "restaurant-a",
    connectionStatus: "connected"
  }), verified);
  for (const connectionStatus of [null, "not_connected", "needs_reauth", "restricted"] as const) {
    assert.equal(retainGmailNoticeAfterLoad(verified, {
      restaurantId: "restaurant-a",
      connectionStatus
    }), null, `${connectionStatus} contradicts the verified success`);
  }
  assert.equal(retainGmailNoticeAfterLoad(verified, {
    restaurantId: "restaurant-b",
    connectionStatus: "connected"
  }), null, "another restaurant's connection is not evidence for this success");
});

test("accepted Gmail loads never drop mutation or provider notices", () => {
  const unrelated: { title: string; verifiedRestaurantId?: string } = { title: "Gmail disconnected" };

  for (const connectionStatus of [null, "connected", "not_connected", "needs_reauth", "restricted"] as const) {
    assert.equal(retainGmailNoticeAfterLoad(unrelated, {
      restaurantId: "restaurant-a",
      connectionStatus
    }), unrelated);
  }
  assert.equal(retainGmailNoticeAfterLoad(null, {
    restaurantId: "restaurant-a",
    connectionStatus: "connected"
  }), null);
});

test("a Gmail action is current only while its restaurant and generation both match", () => {
  const action = { restaurantId: "restaurant-a", generation: 1 };

  assert.equal(isGmailActionCurrent(action, { restaurantId: "restaurant-a", generation: 1 }), true);
  assert.equal(
    isGmailActionCurrent(action, { restaurantId: "restaurant-a", generation: 3 }),
    false,
    "switching A to B to A restores the restaurant but not the generation"
  );
  assert.equal(isGmailActionCurrent(action, { restaurantId: "restaurant-b", generation: 1 }), false);
  assert.equal(isGmailActionCurrent(action, { restaurantId: "restaurant-b", generation: 2 }), false);
  assert.equal(isGmailActionCurrent(action, { restaurantId: null, generation: 1 }), false);
});

test("only a recognized Gmail return that has not been processed owns the initial read", () => {
  assert.equal(hasUnprocessedGmailReturn("connected", undefined), true);
  assert.equal(hasUnprocessedGmailReturn("connection_failed", undefined), true);
  assert.equal(hasUnprocessedGmailReturn("connection_failed", "connected"), true);
  assert.equal(hasUnprocessedGmailReturn("connected", "connected"), false);
  assert.equal(hasUnprocessedGmailReturn("connection_failed", "connection_failed"), false);
  assert.equal(hasUnprocessedGmailReturn(undefined, undefined), false);
  assert.equal(hasUnprocessedGmailReturn("unexpected", undefined), false);
});
