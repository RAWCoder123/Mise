# Ready cut: outreach message sending approved_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-sending-approved-at-evidence-ready`  
Ready re-cut of draft **#1339**

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1337 / ready
#1665 closes null `approved_at` on sent/delivered INSERT only; tip #1328 /
ready #1663 closes null `sent_at` on those terminal statuses. Hosted send
transitions preserve `approved_at` on UPDATE into `sending`, but direct /
service_role inserts can still mint `sending` messages with null
`approved_at`. Authenticated client DML is already revoked; service_role
retains INSERT.

## Change

- Domain helper `validateOutreachMessageSendingApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261209230000_outreach_message_sending_approved_at_evidence.sql`
  (forward-dated past `20261209220000` outreach message last_event_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / failure / terminal sent inserts and mark-sending UPDATEs remain
  allowed
- Terminal sent/delivered approval-time inserts stay with #1337 / #1665
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1339** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1666. Sibling of outreach message
sent/delivered approved_at (#1337 / ready #1665), sent_at (#1328 / ready
#1663), failure evidence (#1326 / ready #1661), and webhook-terminal
last_event_at (#1341 / ready #1666). Soft contested merge:

- stamp `last_error` and `last_event_at` on the failed success fixture for
  coexistence with ready **#1661** and ready **#1666**;
- sibling tips do not INSERT `sending` success fixtures without
  `approved_at`.

Leave bounced / complained / suppressed / cancelled alone. Hosted writers
INSERT draft/approved and preserve approval time on UPDATE into sending.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1339**.

Deploy the additive migration before hosted use.
