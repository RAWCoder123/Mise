/**
 * Structural audit evidence for outreach message approval-time attribution on
 * bounce and complaint terminal statuses.
 *
 * `public.outreach_messages.approved_at` is nullable because draft / failed /
 * send_unknown / cancelled / suppressed rows legitimately leave it null until
 * a later approval UPDATE stamps the timestamp (and some of those statuses
 * never receive an approval stamp). Soft table constraints only require
 * `approved_at` when `status = 'approved'`. Tip #1337 closes null
 * `approved_at` on sent / delivered INSERT only; tip #1339 closes null
 * `approved_at` on sending INSERT only. Tips #1341 / #1342 / #1350 close
 * last_event_at / last_error / sent_at evidence on bounce / complaint INSERT
 * paths; approval-time inserts for bounce and complaint remain unconstrained
 * on current main and on those tips.
 *
 * A bounce or spam complaint from the provider implies the message was
 * previously accepted for delivery through an approved send path. Hosted
 * draft writers stamp `approved_at` when status becomes `approved` (including
 * the auto-approve path when `require_message_review` is false). Send and
 * webhook UPDATEs into `bounced` / `complained` preserve the prior approval
 * timestamp. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint `bounced` / `complained` rows with
 * `approved_at` null — a terminal provider claim that audit analysis cannot
 * place onto a prior approved draft.
 *
 * This tip fails closed on INSERT when status claims `bounced` or
 * `complained` without a non-null `approved_at`. It does not restore a
 * table-level NOT NULL / status-implies-approval CHECK (that would expand
 * beyond this INSERT-only tip boundary and block legitimate draft / failure /
 * cancelled rows), rewrite outreach-agent / outreach-webhook writers, or
 * require approval time when status is still draft / approved / sending /
 * sent / delivered / failed / send_unknown / cancelled or already suppressed.
 * Orthogonal to tip stacks #1263–#1350, including outreach message
 * approved_at on sent/delivered (#1337) and sending (#1339), bounce/complaint
 * sent_at (#1350), last_event_at (#1341), and last_error (#1342). Soft
 * contested merge: fail fixtures stamp `sent_at`, `last_event_at`, and
 * non-blank `last_error` so #1350 / #1341 / #1342 do not shadow this tip's
 * exact error; #1350 / #1341 / #1342 bounce / complaint success fixtures that
 * omit `approved_at` need the approval timestamp once this lands. Leave
 * suppressed alone — pre-send suppression / cancel paths remain outside this
 * tip's bounce/complaint boundary.
 */

export type OutreachMessageBounceApprovedAtStatus =
  | "draft"
  | "approved"
  | "sending"
  | "sent"
  | "delivered"
  | "failed"
  | "send_unknown"
  | "bounced"
  | "complained"
  | "suppressed"
  | "cancelled";

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

function requiresApprovalTime(status: string | null | undefined): boolean {
  return status === "bounced" || status === "complained";
}

/**
 * Domain rejection reason for missing approval-time attribution on a bounced
 * or complained outreach message insert. Returns null when status is not
 * bounced/complained, or when a non-empty approved_at value is present for
 * those statuses.
 */
export function validateOutreachMessageBounceApprovedAtEvidence(input: {
  status?: OutreachMessageBounceApprovedAtStatus | string | null;
  approvedAt?: string | Date | null;
}): string | null {
  if (!requiresApprovalTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.approvedAt)) {
    return "missing_approved_at";
  }
  return null;
}
