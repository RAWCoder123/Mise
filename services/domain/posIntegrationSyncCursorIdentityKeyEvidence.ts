/**
 * Structural audit evidence for POS integration sync_cursor identity keys.
 *
 * On current main, `public.pos_integrations.sync_cursor` is nullable text with
 * no shape CHECK. Leading/trailing whitespace and whitespace-only values are
 * accepted. Hosted Square sync writers stamp
 * `nullif(left(coalesce(p_sync_cursor, ''), 500), '')` without btrim, so a
 * padded provider cursor can be stored as a durable resume token that no longer
 * exact-equals the provider's trimmed cursor on the next sync. Edge
 * `sync-pos-sales` / `square-webhooks` currently forward null and do not rewrite
 * the cursor. Trusted direct service_role inserts/updates, fixtures, and future
 * writers can still stamp padding.
 *
 * This tip only fails closed when a non-null sync_cursor retains
 * leading/trailing whitespace. Null remains a valid not-yet-synced /
 * disconnect-cleared state. Length truncation stays with the hosted writers;
 * ASCII-class / locale pins stay with open tip #476. Sync RPCs and Edge writers
 * are not rewritten.
 */

/**
 * Domain rejection reason for a padded POS integration sync cursor.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosIntegrationSyncCursorEvidence(input: {
  syncCursor: string | null;
}): string | null {
  if (input.syncCursor == null) return null;
  if (input.syncCursor !== input.syncCursor.trim()) {
    return "invalid_sync_cursor_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS integration sync cursor is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosIntegrationSyncCursor(
  syncCursor: string | null
): string | null {
  const evidence = validatePosIntegrationSyncCursorEvidence({ syncCursor });
  if (evidence) {
    throw new Error("POS integration sync cursor must be unpadded");
  }
  return syncCursor;
}
