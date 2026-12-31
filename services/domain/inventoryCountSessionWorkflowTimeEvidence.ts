/**
 * Structural audit evidence for inventory count-session workflow times when
 * the matching workflow actor is already present.
 *
 * Soft CHECKs already require submitted_at / approved_at / cancelled_at when
 * status is submitted / approved / cancelled. They do not require those
 * timestamps whenever the matching actor column is already stamped. Hosted
 * submit / approve / cancel RPCs stamp actor and time together via UPDATE, but
 * any INSERT that reaches the table can still mint submitted_by / approved_by /
 * cancelled_by with a null matching timestamp — an attributed workflow stamp
 * that Activity / audit analysis cannot place onto a time.
 *
 * This tip fails closed on INSERT when a workflow actor is set and the matching
 * timestamp is null. It does not restore a table-level actor-implies-time CHECK
 * (that would expand beyond this INSERT-only tip boundary), rewrite
 * begin/submit/approve/cancel writers, or require times when the matching actor
 * is still null. Account-deletion anonymization clears actors via UPDATE and
 * leaves timestamps intact. Soft-seq onto tip stacks #1263–#1367 / soft-seq
 * #1922, including workflow-actor tip #1296/#1839 (terminal status ⇒ actor),
 * starter attribution #1295/#1840, and approved-submit tips #1320/#1321.
 * Soft contested merge: none — tip attributed fixtures already stamp matching
 * pairs. Soft additive with companion time⇒actor tip soft-seq of alone-OK
 * #1533/#1372 on the same tip stack — neither tip left an explicit leave-alone
 * soft-null for the opposite direction; coexistence is the dual BEFORE INSERT
 * pair only.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing workflow time when the matching actor is
 * already present on a count-session insert. Returns null when every stamped
 * actor has a matching non-empty timestamp, or when no workflow actor is set.
 */
export function validateInventoryCountSessionWorkflowTimeEvidence(input: {
  submittedBy?: string | null;
  submittedAt?: string | Date | null;
  approvedBy?: string | null;
  approvedAt?: string | Date | null;
  cancelledBy?: string | null;
  cancelledAt?: string | Date | null;
}): string | null {
  if (hasActor(input.submittedBy) && !hasTime(input.submittedAt)) {
    return "missing_submitted_at";
  }
  if (hasActor(input.approvedBy) && !hasTime(input.approvedAt)) {
    return "missing_approved_at";
  }
  if (hasActor(input.cancelledBy) && !hasTime(input.cancelledAt)) {
    return "missing_cancelled_at";
  }
  return null;
}
