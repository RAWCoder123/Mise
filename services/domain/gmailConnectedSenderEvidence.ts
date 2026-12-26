/**
 * Structural audit evidence for Gmail connection sender attribution when
 * status is connected.
 *
 * `public.restaurant_email_connections.sender_email` is nullable because
 * not_connected / needs_reauth / restricted rows legitimately leave it null.
 * Soft table constraints do not require a non-empty sender when status is
 * connected. Hosted OAuth completion stamps status=connected together with a
 * normalized sender_email (and last_verified_at) on INSERT / UPSERT. Claim and
 * supplier-send paths fail closed when a connected row has a null sender, but
 * the row can still read as connected in Settings / readiness UI.
 *
 * On current main, any INSERT that reaches the table can still mint
 * status='connected' with null or blank sender_email — a connected signal
 * without the verified sender address operators and send claims rely on.
 * Authenticated client DML is already revoked; service_role / SECURITY DEFINER
 * / direct INSERT paths still reach the table. Fail and disconnect writers
 * INSERT not_connected / needs_reauth / restricted with sender null.
 *
 * This tip fails closed on INSERT when status is connected and sender_email is
 * null or blank after trim. It does not restore a table-level NOT NULL /
 * connected-implies-sender CHECK (that would also force sender on UPDATE paths
 * outside this tip's INSERT boundary), rewrite Gmail OAuth / disconnect
 * writers, or require last_verified_at when connected (fixtures and prior scout
 * leave that alone). Soft-seq of alone-OK #1660 / draft #1346 onto tip #1804.
 * Orthogonal to tip stacks through #1804 (including Gmail / Square OAuth flow
 * evidence on private.*_oauth_flows). Soft contested merge: none of today's
 * connected INSERT fixtures omit sender_email. Leave not_connected /
 * needs_reauth / restricted inserts without sender alone.
 */

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing sender attribution on a connected Gmail
 * connection insert. Returns null when status is not connected, or when a
 * non-empty sender_email is present after trim.
 */
export function validateGmailConnectedSenderEvidence(input: {
  status?: string | null;
  senderEmail?: string | null;
}): string | null {
  if (input.status !== "connected") {
    return null;
  }
  if (!hasText(input.senderEmail)) {
    return "missing_sender_email";
  }
  return null;
}
