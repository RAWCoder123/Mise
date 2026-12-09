/**
 * Structural audit evidence for Square OAuth flow failure-time attribution
 * when a failure_code is present.
 *
 * `private.square_oauth_flows.failed_at` is nullable because open flows and
 * successful completions (`completed_at`) legitimately leave it null. Soft
 * table constraints only forbid completed_at and failed_at together; they do
 * not require failed_at when failure_code is set. Tip #1324 / ready #1654
 * closes null / blank failure_code when failed_at is already set. Hosted
 * `service_fail_square_oauth` stamps both failed_at and failure_code together
 * on UPDATE.
 *
 * On current main, any INSERT that reaches the table can still mint a row
 * with a non-empty failure_code and failed_at null — a failure reason hanging
 * on a flow that still looks open to the expiry index
 * (`completed_at is null and failed_at is null`). Client and service_role DML
 * are already revoked; SECURITY DEFINER / direct INSERT paths still reach the
 * table. Begin writers INSERT open flows with both fields null, then stamp
 * evidence on the fail UPDATE.
 *
 * This tip fails closed on INSERT when failure_code is non-empty after trim
 * without a non-null failed_at. It does not restore a table-level NOT NULL /
 * failure_code-implies-failed_at CHECK (that would also force failure time on
 * UPDATE paths outside this tip's INSERT boundary and block legitimate open /
 * completed rows), rewrite Square OAuth writers, or require failed_at when
 * failure_code is still null/blank. Orthogonal to tip stacks through #1658 /
 * ready cuts of Square OAuth failure evidence (#1324 / #1654), Square OAuth
 * claim-time evidence (#1331 / #1657), and Gmail OAuth failed_at evidence
 * (#1344 / #1658). Soft contested merge: #1654 fixtures that mint a
 * non-empty failure_code without failed_at (none today) would need the
 * timestamp once this lands. Soft contested merge with #1657: completed_at
 * fixture stamps claimed_at so both tips can land together. Leave open /
 * completed inserts without failure_code alone. Sibling of Gmail OAuth
 * failed_at evidence (ready #1658). Ready re-cut of draft #1345.
 */

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing failure-time attribution on a Square
 * OAuth flow insert that already carries a failure_code. Returns null when
 * failure_code is null/blank after trim, or when a failed_at timestamp is
 * present.
 */
export function validateSquareOauthFailedAtEvidence(input: {
  failedAt?: string | Date | null;
  failureCode?: string | null;
}): string | null {
  if (!hasText(input.failureCode)) {
    return null;
  }
  if (!hasTimestamp(input.failedAt)) {
    return "missing_failed_at";
  }
  return null;
}
