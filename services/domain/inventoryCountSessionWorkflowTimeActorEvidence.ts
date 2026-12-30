/**
 * Structural audit evidence for inventory-count-session workflow actors when
 * the matching workflow timestamps are already present.
 *
 * Soft CHECKs already require submitted_at / approved_at / cancelled_at when
 * status is submitted / approved / cancelled. Soft status tip #1296 requires
 * the matching actors only when status is already terminal. Neither requires
 * an actor whenever the matching timestamp is already stamped. Hosted submit /
 * approve / cancel writers stamp actor and time together via UPDATE, but any
 * INSERT that reaches the table can still mint submitted_at / approved_at /
 * cancelled_at with a null matching actor — including on in_progress rows
 * where the status tips never demand a workflow actor. That leaves a workflow
 * timestamp that Activity / audit analysis cannot place onto an attributable
 * actor.
 *
 * This tip fails closed on INSERT when a workflow timestamp is set and the
 * matching actor is null. It does not restore a table-level
 * time-implies-actor CHECK (that would expand beyond this INSERT-only tip
 * boundary and would block account-deletion anonymization UPDATEs that clear
 * actors while preserving times), rewrite any count-session writer, or
 * require actors when the matching timestamp is still null. Dual of the
 * status⇒actor tip (#1296/#1839) and companion dual of the actor⇒time tip
 * (#1368/#1532 soft-seq #1923). Soft contested merge: none — tip attributed
 * fixtures already stamp matching pairs. Soft-seq onto tip stacks #1263–#1368 /
 * soft-seq #1923, including approved-submit tips #1320/#1321 and starter
 * attribution #1295/#1840. Soft additive: attributed approved accept stamps
 * submitted_by / submitted_at for tip #1816/#1817 coexistence.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing workflow actors when the matching
 * workflow timestamps are already present on a count-session insert. Returns
 * null when every stamped time has a matching non-empty actor, or when no
 * workflow times are set.
 */
export function validateInventoryCountSessionWorkflowTimeActorEvidence(input: {
  submittedBy?: string | null;
  submittedAt?: string | Date | null;
  approvedBy?: string | null;
  approvedAt?: string | Date | null;
  cancelledBy?: string | null;
  cancelledAt?: string | Date | null;
}): string | null {
  if (hasTime(input.submittedAt) && !hasActor(input.submittedBy)) {
    return "missing_submitted_by";
  }
  if (hasTime(input.approvedAt) && !hasActor(input.approvedBy)) {
    return "missing_approved_by";
  }
  if (hasTime(input.cancelledAt) && !hasActor(input.cancelledBy)) {
    return "missing_cancelled_by";
  }
  return null;
}
