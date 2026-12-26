import assert from "node:assert/strict";
import test from "node:test";

import {
  isGmailActionCurrent,
  isGmailReturnReadInFlight,
  presentGmailNotice,
  releaseGmailReturnRead,
  resolveGmailReturnAuthority,
  resolveGmailReturnVerification,
  retainGmailNoticeAfterLoad,
  shouldDeferGmailRead
} from "../services/presentation/gmailReturnVerification";
import { presentRestaurantScopedHubActionsEditable } from "../services/presentation/hubLoadState";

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

const restaurantId = "restaurant-a";
const connectedNotice = { title: "Gmail connected", restaurantId, evidence: "connected" } as const;
const notConnectedNotice = { title: "Gmail not confirmed", restaurantId, evidence: "not_connected" } as const;
const providerNotice = { title: "Google did not complete authorization", restaurantId };
const statuses = [null, "connected", "not_connected", "needs_reauth", "restricted"] as const;

test("accepted Gmail reads discard connected and not-connected evidence when contradicted", () => {
  for (const connectionStatus of statuses) {
    const read = { restaurantId, connectionStatus };
    const connected = connectionStatus === "connected";
    assert.equal(retainGmailNoticeAfterLoad(connectedNotice, read), connected ? connectedNotice : null);
    assert.equal(retainGmailNoticeAfterLoad(notConnectedNotice, read), connected ? null : notConnectedNotice);
  }
});

test("accepted Gmail reads retain unrelated notices only for the same restaurant", () => {
  for (const connectionStatus of statuses) {
    assert.equal(retainGmailNoticeAfterLoad(providerNotice, { restaurantId, connectionStatus }), providerNotice);
  }
  assert.equal(retainGmailNoticeAfterLoad(providerNotice, {
    restaurantId: "restaurant-b",
    connectionStatus: "connected"
  }), null);
  assert.equal(retainGmailNoticeAfterLoad(null, {
    restaurantId,
    connectionStatus: "connected"
  }), null);
});

test("a restaurant switch hides all old Gmail notices in its first render", () => {
  assert.equal(typeof presentGmailNotice, "function", "Gmail needs a synchronous notice presentation boundary");

  for (const activeRestaurant of ["restaurant-b", undefined]) {
    for (const notice of [connectedNotice, notConnectedNotice, providerNotice]) {
      assert.equal(presentGmailNotice(notice, {
        restaurantId: activeRestaurant,
        loadState: "ready",
        connectionStatus: notice === notConnectedNotice ? "not_connected" : "connected"
      }), null);
    }
  }
});

test("Gmail evidence is hidden while the hub is loading or unavailable, even with matching status", () => {
  assert.equal(typeof presentGmailNotice, "function", "Gmail needs a render-time readiness check");

  for (const loadState of ["loading", "error", "ready"] as const) {
    assert.equal(presentGmailNotice(connectedNotice, {
      restaurantId, loadState, connectionStatus: "connected"
    }), loadState === "ready" ? connectedNotice : null);
    assert.equal(presentGmailNotice(notConnectedNotice, {
      restaurantId, loadState, connectionStatus: "not_connected"
    }), loadState === "ready" ? notConnectedNotice : null);
    assert.equal(presentGmailNotice(providerNotice, {
      restaurantId, loadState, connectionStatus: "connected"
    }), providerNotice, "unrelated notices carry no state claim; the screen can prioritize Retry separately");
  }
});

test("Gmail notice presentation cannot display evidence contradicted by the current connection", () => {
  assert.equal(typeof presentGmailNotice, "function", "Gmail needs a render-time contradiction check");

  for (const connectionStatus of statuses) {
    const state = { restaurantId, loadState: "ready" as const, connectionStatus };
    const connected = connectionStatus === "connected";
    assert.equal(presentGmailNotice(connectedNotice, state), connected ? connectedNotice : null);
    assert.equal(presentGmailNotice(notConnectedNotice, state), connected ? null : notConnectedNotice);
    assert.equal(presentGmailNotice(providerNotice, state), providerNotice);
  }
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
  assert.equal(isGmailActionCurrent(action, { restaurantId: null, generation: 2 }), false, "unmounted");
  const replacement = { ...action, generation: 2 };
  assert.equal(isGmailActionCurrent(action, replacement), false, "a newer action for the same restaurant retired it");
  assert.equal(isGmailActionCurrent(replacement, replacement), true);
});

test("both recognized Gmail queries defer focus reads before or during return processing", () => {
  assert.equal(typeof shouldDeferGmailRead, "function", "focus needs a return ownership decision");

  for (const result of ["connected", "connection_failed"]) {
    assert.equal(shouldDeferGmailRead(result, false, false), true, "focus initializes first");
    assert.equal(shouldDeferGmailRead(result, true, true), true, "the return effect initializes first");
  }
  assert.equal(shouldDeferGmailRead("unexpected", false, false), false);
  assert.equal(shouldDeferGmailRead(["connected", "connection_failed"], false, false), false);
});

test("Gmail return ownership survives query consumption and expires for a later real refocus", () => {
  assert.equal(typeof shouldDeferGmailRead, "function", "focus needs a return ownership decision");

  assert.equal(shouldDeferGmailRead(undefined, true, false), true, "the query cleared before the read settled");
  assert.equal(shouldDeferGmailRead(undefined, false, true), true, "focus initializes after query and read settled");
  assert.equal(shouldDeferGmailRead(undefined, false, false), false, "the original focus ended");
});

test("an unclaimed connected return has no retained authority in its first render", () => {
  assert.equal(typeof resolveGmailReturnAuthority, "function", "Gmail needs a render-time return boundary");

  for (const loadState of ["ready", "error", "loading"] as const) {
    for (const claimedResult of [undefined, "connection_failed"] as const) {
      const authority = resolveGmailReturnAuthority({
        queryResult: "connected",
        claimedResult,
        pendingResult: claimedResult,
        loadState
      });
      const hubReady = authority.loadState === "ready";

      assert.equal(resolveGmailReturnVerification({ ...authority, connectionStatus: "connected" }), "verifying");
      assert.equal(presentRestaurantScopedHubActionsEditable({ allowed: true, hubReady, busy: false }), false);
      assert.equal(presentGmailNotice(connectedNotice, {
        restaurantId,
        loadState: authority.loadState,
        connectionStatus: "connected"
      }), null);
    }
  }
});

test("a claimed connected return follows its read, then releases the screen once terminal", () => {
  assert.equal(typeof resolveGmailReturnAuthority, "function", "Gmail needs a render-time return boundary");
  const claimed = { queryResult: "connected", claimedResult: "connected" } as const;
  const verificationFor = (loadState: "loading" | "error" | "ready") => resolveGmailReturnVerification({
    ...resolveGmailReturnAuthority({ ...claimed, pendingResult: "connected", loadState }),
    connectionStatus: "connected"
  });

  assert.equal(verificationFor("loading"), "verifying");
  assert.equal(verificationFor("error"), "load_error");
  assert.equal(verificationFor("ready"), "connected");
  assert.deepEqual(
    resolveGmailReturnAuthority({ ...claimed, pendingResult: undefined, loadState: "ready" }),
    { result: undefined, loadState: "ready" },
    "a settled or abandoned return must not invalidate again while its query is still attached"
  );
});

test("failed and absent Gmail queries leave retained authority alone", () => {
  assert.equal(typeof resolveGmailReturnAuthority, "function", "Gmail needs a render-time return boundary");

  assert.deepEqual(resolveGmailReturnAuthority({
    queryResult: "connection_failed",
    claimedResult: undefined,
    pendingResult: undefined,
    loadState: "ready"
  }), { result: undefined, loadState: "ready" });
  assert.deepEqual(resolveGmailReturnAuthority({
    queryResult: "connection_failed",
    claimedResult: "connection_failed",
    pendingResult: "connection_failed",
    loadState: "ready"
  }), { result: "connection_failed", loadState: "ready" });
  assert.deepEqual(resolveGmailReturnAuthority({
    queryResult: undefined,
    claimedResult: "connected",
    pendingResult: "connected",
    loadState: "ready"
  }), { result: undefined, loadState: "ready" });
});

test("a newer read retires Gmail return ownership before the superseded read settles", () => {
  assert.equal(typeof isGmailReturnReadInFlight, "function", "return ownership needs a request generation");
  let generation = 0;
  const owner = ++generation;
  const defersForegroundRead = () => shouldDeferGmailRead(undefined, isGmailReturnReadInFlight(owner, generation));

  assert.equal(defersForegroundRead(), true);
  generation += 1; // A manual or normal read starts; the return read is still unsettled.
  assert.equal(defersForegroundRead(), false);
  assert.equal(isGmailReturnReadInFlight(null, generation), false);
});

test("settling an obsolete Gmail read cannot clear newer return ownership", () => {
  assert.equal(typeof releaseGmailReturnRead, "function", "return ownership needs a generation-bound release");
  const obsolete = 1;
  const newer = 3;

  const owner = releaseGmailReturnRead(newer, obsolete);
  assert.equal(owner, newer);
  assert.equal(isGmailReturnReadInFlight(owner, newer), true);
  assert.equal(releaseGmailReturnRead(owner, newer), null);
  assert.equal(releaseGmailReturnRead(null, obsolete), null);
});
