# Gmail connected sender_email evidence (2026-11-29)

## Gap

`public.restaurant_email_connections.sender_email` is nullable for
not_connected / needs_reauth / restricted rows. Soft constraints do not require
a non-empty sender when status is connected. Direct / SECURITY DEFINER inserts
can mint `status='connected'` with null or blank `sender_email` — a connected
signal without the verified sender address Settings, readiness, and send claims
rely on. Hosted OAuth completion stamps connected together with a normalized
sender. Fail and disconnect writers INSERT non-connected statuses with sender
null.

## Change

- Domain: `validateGmailConnectedSenderEvidence` → `missing_sender_email`
- Additive BEFORE INSERT tip only (no NOT NULL / connected-implies-sender CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1345. Soft contested merge: none of today's
connected INSERT fixtures omit `sender_email`. Leave not_connected /
needs_reauth / restricted inserts without sender alone. Does not invent
`last_verified_at` when connected (prior scout leave-alone / tenant_isolation
connected fixture omits it).

## Verification

- `npm run typecheck` — passed
- focused connected-sender suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
