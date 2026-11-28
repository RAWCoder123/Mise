# Outreach message sending approved_at evidence (2026-11-28)

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1337 closes null
`approved_at` on sent/delivered INSERT only; tip #1328 closes null `sent_at`
on those terminal statuses. Hosted send transitions preserve `approved_at` on
UPDATE into `sending`, but direct / service_role inserts can still mint
`sending` messages with null `approved_at`. Authenticated client DML is already
revoked; service_role retains INSERT.

## Change

- Domain: `validateOutreachMessageSendingApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1338, including outreach message
sent/delivered approved_at (#1337), sent_at (#1328), and failure evidence
(#1326). Draft writers INSERT without `approved_at` (or stamp it only for
`approved`); send paths preserve evidence on UPDATE. Soft contested merge:
none expected — sibling tips do not INSERT `sending` success fixtures without
`approved_at`. Terminal sent/delivered approval-time inserts stay with #1337.

## Verification

- `npm run typecheck`
- focused sending approved_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker `npm run supabase:test` when available
