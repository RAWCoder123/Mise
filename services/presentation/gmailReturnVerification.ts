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

/** A recognized OAuth return owns the next read until the screen processes it. */
export function hasUnprocessedGmailReturn(
  result: string | undefined,
  processedResult: GmailReturnResult
): boolean {
  return (result === "connected" || result === "connection_failed") && result !== processedResult;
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

/**
 * Re-checks a notice against an accepted connection read. Only notices carrying
 * `verifiedRestaurantId` claim live connected evidence; all others are kept.
 */
export function retainGmailNoticeAfterLoad<Notice extends { verifiedRestaurantId?: string }>(
  notice: Notice | null,
  load: {
    restaurantId: string;
    connectionStatus: RestaurantEmailConnection["status"] | null;
  }
): Notice | null {
  if (!notice?.verifiedRestaurantId) return notice;
  return notice.verifiedRestaurantId === load.restaurantId && load.connectionStatus === "connected"
    ? notice
    : null;
}
