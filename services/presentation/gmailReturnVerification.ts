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
  hub: GmailNoticeConnection & { loadState: RestaurantScopedHubLoadState }
): Notice | null {
  if (notice?.evidence && hub.loadState !== "ready") return null;
  return retainGmailNoticeAfterLoad(notice, hub);
}
