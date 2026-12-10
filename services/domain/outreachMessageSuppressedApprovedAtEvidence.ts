/**
 * Structural audit evidence for outreach message approval-time attribution on
 * suppressed terminal status.
 *
 * `public.outreach_messages.approved_at` is nullable because draft / failed /
 * send_unknown / cancelled / bounced / complained rows legitimately leave it
 * null until a later approval UPDATE stamps the timestamp (and some of those
 * statuses never receive an approval stamp). Soft table constraints only
 * require `approved_at` when `status = 'approved'`. Tip #1337 closes null
 * `approved_at` on sent / delivered INSERT only; tip #1339 closes null
 * `approved_at` on sending INSERT only; tip #1351 closes null `approved_at`
 * on bounced / complained INSERT only. Tips #1341 / #1342 / #1354 / #1355
 * close last_event_at / last_error / provider_message_id / sent_at evidence
 * on suppressed INSERT paths; approval-time inserts for suppressed remain
 * unconstrained on current main and on those tips.
 *
 * A provider suppression event implies the message was previously accepted
 * for delivery through an approved send path. Hosted draft writers stamp
 * `approved_at` when status becomes `approved` (including the auto-approve
 * path when `require_message_review` is false). Send and webhook UPDATEs
 * into `suppressed` for `email.suppressed` → `provider_suppression` preserve
 * the prior approval timestamp. Pre-send unsubscribe / cancel paths set
 * draft / approved messages to cancelled, not suppressed. Authenticated
 * client DML is already revoked; service_role retains INSERT and can still
 * mint `suppressed` rows with `approved_at` null — a terminal provider claim
 * that audit analysis cannot place onto a prior approved draft.
 *
 * This tip fails closed on INSERT when status claims `suppressed` without a
 * non-null `approved_at`. It does not restore a table-level NOT NULL /
 * status-implies-approval CHECK (that would expand beyond this INSERT-only
 * tip boundary and block legitimate draft / failure / cancelled rows),
 * rewrite outreach-agent / outreach-webhook writers, or require approval
 * time when status is still draft / approved / sending / sent / delivered /
 * failed / send_unknown / cancelled or already bounced / complained.
 * Orthogonal to tip stacks through #1679, including outreach message
 * approved_at on sent/delivered (#1337 / ready #1665), sending (#1339), and
 * bounce/complaint (#1351), suppressed sent_at (#1355), last_event_at
 * (#1341 / ready #1666), last_error (#1342), provider_message_id (#1354),
 * cancelled last_error (#1357 / ready #1678), and openai model_name
 * (#1359 / ready #1679). Soft contested merge: fail fixtures stamp
 * `sent_at`, `last_event_at`, non-blank `last_error`, and non-empty
 * `provider_message_id` so #1355 / #1341 / #1342 / #1354 do not shadow this
 * tip's exact error; failed leave-alone stamps `last_error` and
 * `last_event_at` for #1326 / #1661 / #1341 / #1666; #1355 / #1341 / #1342 /
 * #1354 suppressed leave-alone or success fixtures that omit `approved_at`
 * need the approval timestamp once this lands. Leave bounced / complained
 * under #1351; leave cancelled / failed / send_unknown alone. Leave
 * deterministic_fallback openai model_name alone under #1679.
 */

export type OutreachMessageSuppressedApprovedAtStatus =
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
  return status === "suppressed";
}

/**
 * Domain rejection reason for missing approval-time attribution on a
 * suppressed outreach message insert. Returns null when status is not
 * suppressed, or when a non-empty approved_at value is present for that
 * status.
 */
export function validateOutreachMessageSuppressedApprovedAtEvidence(input: {
  status?: OutreachMessageSuppressedApprovedAtStatus | string | null;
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
