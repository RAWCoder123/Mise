/**
 * Structural audit evidence for Mise-action reversal attribution.
 *
 * `mise_actions.rollback_reference` is nullable because non-reversed statuses
 * (`prepared`, `waiting_for_approval`, `approved`, `executed`, `failed`, …)
 * legitimately leave it null. Domain `markReversed` already takes a rollback
 * reference argument (trimmed) when advancing an action to `reversed`, but
 * on current main any INSERT that reaches the table can still mint a
 * `reversed` action with `rollback_reference` null — a terminal reversal
 * claim that Activity / audit analysis cannot explain.
 *
 * Writers normally INSERT pre-execution or executed statuses and only later
 * UPDATE into `reversed` with a stamped rollback reference, so those
 * pre-reversal inserts legitimately leave the field null.
 *
 * This tip fails closed on INSERT when status claims `reversed` without a
 * non-empty `rollback_reference`. It does not restore table-level NOT NULL /
 * status-implies-reference CHECK (that would block legitimate non-reversed
 * rows), rewrite `decide_mise_action` / failure writers, or require a
 * rollback reference when status is still pre-reversal. Soft-seq of alone-OK
 * #1648 (draft #1306) onto tip #1818; orthogonal to tip stacks through sales
 * imports failure evidence, approved count-session submit-time / submitter,
 * supplier email delivery failure, recipe confirmed-by, outreach, OAuth, and
 * POS catalog evidence. This tip's `executed` fixture already stamps
 * `executed_at`; tip waiting_for_approval fixtures remain untouched.
 */

export type MiseActionRollbackStatus =
  | "prepared"
  | "waiting_for_approval"
  | "approved"
  | "rejected"
  | "executing"
  | "executed"
  | "failed"
  | "cancelled"
  | "reversed"
  | "unverified";

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing rollback evidence on insert.
 * Returns null when the status does not require a rollback reference, or when
 * a non-empty rollback_reference is present.
 */
export function validateMiseActionsRollbackEvidence(input: {
  status: MiseActionRollbackStatus | string | null | undefined;
  rollbackReference?: string | null;
}): string | null {
  if (input.status !== "reversed") {
    return null;
  }
  if (!hasText(input.rollbackReference)) {
    return "missing_rollback_reference";
  }
  return null;
}
