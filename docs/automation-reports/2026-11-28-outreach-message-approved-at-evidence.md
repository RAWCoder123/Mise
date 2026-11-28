# Outreach message approved_at evidence INSERT tip (2026-11-28)

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1328 closes null
`sent_at` on sent/delivered INSERT only. Hosted send transitions preserve
`approved_at` on UPDATE, but direct / service_role inserts can still mint
`sent` or `delivered` messages with null `approved_at`. Authenticated client
DML is already revoked; service_role retains INSERT.

## Change

- Domain: `validateOutreachMessageApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1336, including outreach message sent_at
(#1328) and failure evidence (#1326). Draft writers INSERT without
`approved_at` (or stamp it only for `approved`); send paths preserve evidence
on UPDATE. Soft contested merge: #1328 / #1326 sent success fixtures that omit
`approved_at` need the approval timestamp once this lands.

## Verification

- `npm run typecheck`
- focused outreach-message approved_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker `npm run supabase:test` when available
