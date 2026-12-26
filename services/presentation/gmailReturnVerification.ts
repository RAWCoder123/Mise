import type { RestaurantEmailConnection } from "../../types/mise";
import type { RestaurantScopedHubLoadState } from "./hubLoadState";

export type GmailReturnResult = "connected" | "connection_failed" | undefined;
export type GmailReturnVerificationState =
  | "none"
  | "verifying"
  | "connected"
  | "failed"
  | "load_error";

export interface GmailNoticeScope {
  restaurantId: string;
  evidence?: "connected" | "not_connected";
}

interface GmailNoticeConnection {
  restaurantId: string | null | undefined;
  connectionStatus: RestaurantEmailConnection["status"] | null;
}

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

export function parseGmailReturnResult(result: string | string[] | undefined): GmailReturnResult {
  return result === "connected" || result === "connection_failed" ? result : undefined;
}

/**
 * A `connected` query that no effect has claimed yet must drop retained authority
 * during render: waiting for the claim would paint the previous card and controls once.
 * A claimed query with no pending return is settled or abandoned, so it passes through.
 */
export function resolveGmailReturnAuthority(input: {
  queryResult: GmailReturnResult;
  claimedResult: GmailReturnResult;
  pendingResult: GmailReturnResult;
  loadState: RestaurantScopedHubLoadState;
}): { result: GmailReturnResult; loadState: RestaurantScopedHubLoadState } {
  if (input.queryResult === "connected" && input.claimedResult !== "connected") {
    return { result: "connected", loadState: "loading" };
  }
  return {
    result: input.pendingResult === input.queryResult ? input.pendingResult : undefined,
    loadState: input.loadState
  };
}

/** A return read owns deferral only while its request generation can still be accepted. */
export function isGmailReturnReadInFlight(owner: number | null, requestGeneration: number): boolean {
  return owner === requestGeneration;
}

export function releaseGmailReturnRead(owner: number | null, settledGeneration: number): number | null {
  return owner === settledGeneration ? null : owner;
}

/** Focus may initialize after the return read and the query have both settled. */
export function shouldDeferGmailRead(
  result: string | string[] | undefined,
  returnReadInFlight: boolean,
  returnReadOwnsFocus = false
): boolean {
  return returnReadInFlight || returnReadOwnsFocus || parseGmailReturnResult(result) !== undefined;
}

/**
 * Restaurant identity alone cannot reject a late result after A→B→A, so the
 * generation captured when the action started must still be current too.
 */
export function isGmailActionCurrent(
  action: { restaurantId: string; generation: number },
  current: { restaurantId: string | null; generation: number }
): boolean {
  return action.restaurantId === current.restaurantId && action.generation === current.generation;
}

export type GmailAction = "connect" | "disconnect" | "refresh";

/** The screen's refs for read acceptance and action ownership. */
export interface GmailLifecycleRefs {
  requestId: { current: number };
  actionLock: { current: GmailAction | null };
  actionGeneration: { current: number };
}

/**
 * Every Gmail read starts here. A refresh only reads, so any read but its own takes
 * over at once instead of waiting for the obsolete promise. Connect and disconnect
 * keep their lock until they settle.
 */
export function startGmailRead(
  refs: GmailLifecycleRefs,
  setBusyAction: (action: GmailAction | null) => void,
  refreshGeneration?: number
): number {
  if (refs.actionLock.current === "refresh" && refs.actionGeneration.current !== refreshGeneration) {
    refs.actionGeneration.current += 1;
    refs.actionLock.current = null;
    setBusyAction(null);
  }
  return ++refs.requestId.current;
}

/** Holds the action lock for one refresh read, unless a newer read retires it first. */
export async function runGmailRefresh(
  refs: GmailLifecycleRefs,
  setBusyAction: (action: GmailAction | null) => void,
  read: (refreshGeneration: number) => Promise<void>
): Promise<void> {
  if (refs.actionLock.current) return;
  const generation = ++refs.actionGeneration.current;
  refs.actionLock.current = "refresh";
  setBusyAction("refresh");
  try {
    await read(generation);
  } finally {
    if (refs.actionGeneration.current === generation) {
      refs.actionLock.current = null;
      setBusyAction(null);
    }
  }
}

/** Retire contradicted evidence on an accepted read so it cannot reappear later. */
export function retainGmailNoticeAfterLoad<Notice extends GmailNoticeScope>(
  notice: Notice | null,
  load: GmailNoticeConnection
): Notice | null {
  if (!notice || notice.restaurantId !== load.restaurantId) return null;
  const evidence = load.connectionStatus === "connected" ? "connected" : "not_connected";
  return !notice.evidence || notice.evidence === evidence ? notice : null;
}

/** Render from the active scope, even before its reset or load effect runs. */
export function presentGmailNotice<Notice extends GmailNoticeScope>(
  notice: Notice | null,
  hub: GmailNoticeConnection & {
    loadState: RestaurantScopedHubLoadState;
    queryResult?: GmailReturnResult;
    claimedResult?: GmailReturnResult;
  }
): Notice | null {
  // A return that no effect has claimed yet is newer than anything already on screen.
  if (hub.queryResult && hub.queryResult !== hub.claimedResult) return null;
  if (notice?.evidence && hub.loadState !== "ready") return null;
  return retainGmailNoticeAfterLoad(notice, hub);
}
