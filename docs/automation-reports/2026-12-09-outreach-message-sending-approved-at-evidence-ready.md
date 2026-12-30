# Soft-seq ready cut: outreach message sending approved_at evidence

Date: 2026-12-25  
Soft-seq of alone-OK **#1667** / draft **#1339** onto tip **#1810** @ `3decf757`  
Branch: `cursor/mise-outreach-message-sending-approved-at-evidence-soft-seq-ready`

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip **#1810** closes
null `approved_at` on sent/delivered INSERT only; tip **#1809** closes null
`sent_at` on those terminal statuses. Hosted send transitions preserve
`approved_at` on UPDATE into `sending`, but direct / service_role inserts can
still mint `sending` messages with null `approved_at`. Authenticated client
DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageSendingApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261210560000_outreach_message_sending_approved_at_evidence.sql`
  (renamed from `20261209230000` past tip #1810 approved_at `20261210550000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / failure / terminal sent inserts and mark-sending UPDATEs remain
  allowed
- Terminal sent/delivered approval-time inserts stay with tip #1810
- pgTAP plan=9 from assertion call sites

## Soft-seq

- Stacked on tip **#1810** @ `3decf757`
- Cherry-pick `d7a5691d` (clean)
- Migration renamed `20261209230000` → `20261210560000`
- Soft contested: stamp `last_error` / `last_event_at` on the failed
  leave-alone for tip **#1806** / **#1808**; tip sibling leave-alones do not
  INSERT `sending` without `approved_at` — no dual leave-alone fixture flip;
  leave bounced / complained / suppressed / cancelled / send_unknown / sent /
  delivered alone

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close alone-OK **#1667** and draft **#1339**. Do not also merge those.
Suggested merge order: … → **#1810** → this PR.

Deploy the additive migration before hosted use.
