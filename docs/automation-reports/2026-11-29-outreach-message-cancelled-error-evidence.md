# Outreach message cancelled error evidence INSERT tip (2026-11-29)

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered rows can omit failure text. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1326 closes null /
blank `last_error` on failed / send_unknown INSERT only. Tip #1342 closes null /
blank `last_error` on bounced / complained / suppressed INSERT only. Hosted
cancel transitions stamp a bounded reason (`recipient_unsubscribed`,
`reply_recorded`, `reply_received`, bounce reasons), but direct / service_role
inserts can still mint `cancelled` messages with null or blank `last_error`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Change

- Domain: `validateOutreachMessageCancelledErrorEvidence` → `missing_last_error`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-error CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1356, including outreach message failure
last_error (#1326) and bounce/complaint/suppression last_error (#1342). Soft
contested merge: none expected — sibling tips leave cancelled alone and do not
INSERT successful cancelled rows without reason text. Leave failed /
send_unknown under #1326; leave bounced / complained / suppressed under #1342.

## Verification

- `npm run typecheck`
- focused outreach-message cancelled-error suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker `npm run supabase:test` when available
