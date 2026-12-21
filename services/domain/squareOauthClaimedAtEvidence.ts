/**
 * Structural audit evidence for Square OAuth flow claim-time attribution on
 * completed flows.
 *
 * `private.square_oauth_flows.claimed_at` is nullable because open flows and
 * pre-claim failures legitimately leave it null. Soft table constraints only
 * forbid completed_at and failed_at together; they do not require claimed_at
 * when completed_at is set. Hosted `service_complete_square_oauth` requires an
 * already-claimed flow before stamping completed_at on UPDATE. Hosted
 * `service_fail_square_oauth` may fail an unclaimed flow (user denial, expiry,
 * superseded begin) and must remain allowed.
 *
 * On current main, any INSERT that reaches the table can still mint a row
 * with `completed_at` set and `claimed_at` null — a "completed" OAuth flow
 * that was never claimed. Client and service_role DML are already revoked;
 * SECURITY DEFINER / direct INSERT paths still reach the table. Begin writers
 * INSERT open flows with claimed_at and completed_at null, then stamp claim
 * and completion on later UPDATEs.
 *
 * This tip fails closed on INSERT when completed_at is present without a
 * non-null claimed_at. It does not restore a table-level NOT NULL /
 * completed-implies-claimed CHECK (that would also force claim evidence on
 * UPDATE paths outside this tip's INSERT boundary), rewrite Square OAuth
 * writers, or require claimed_at for open or failed flows. Soft-seq onto tip
 * #1795 (Gmail OAuth claimed_at). Orthogonal to tip stacks through #1795 /
 * ready cuts of Square OAuth failure evidence (#1324 / #1654) and Gmail
 * OAuth claim-time evidence (#1330 / #1656 / soft-seq #1795). Soft contested
 * merge with #1654's "completed_at without failure evidence" fixture, which
 * currently omits claimed_at — landing order must stamp claimed_at on that
 * assertion. Sibling of Gmail OAuth claim-time evidence (soft-seq #1795).
 * Soft-seq ready-cut of alone-OK #1657 / draft #1331. Tip #1795 does not
 * touch square_oauth_flows, so no coexistence fixture stamps are required.
 */

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing claim-time evidence on a completed
 * Square OAuth flow insert. Returns null when completed_at is absent, or when
 * a claimed_at timestamp is present.
 */
export function validateSquareOauthClaimedAtEvidence(input: {
  completedAt?: string | Date | null;
  claimedAt?: string | Date | null;
}): string | null {
  if (!hasTimestamp(input.completedAt)) {
    return null;
  }
  if (!hasTimestamp(input.claimedAt)) {
    return "missing_claimed_at";
  }
  return null;
}
