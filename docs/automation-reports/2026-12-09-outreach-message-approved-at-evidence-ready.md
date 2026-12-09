# Ready cut: outreach message sent/delivered approved_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-approved-at-evidence-ready`  
Ready re-cut of draft **#1337**

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1328 / ready
#1663 closes null `sent_at` on sent/delivered INSERT only. Hosted send
transitions preserve `approved_at` on UPDATE into `sent`, but direct /
service_role inserts can still mint `sent` or `delivered` messages with null
`approved_at`. Authenticated client DML is already revoked; service_role
retains INSERT.

## Change

- Domain helper `validateOutreachMessageApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261209210000_outreach_message_approved_at_evidence.sql`
  (forward-dated past `20261209200000` outreach agent-run completed_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / failure inserts and mark-sent UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1337** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1664. Sibling of outreach message sent_at
evidence (#1328 / ready #1663) and failure evidence (#1326 / ready #1661). Soft
contested merge:

- stamp `sent_at` on null-reject and success sent/delivered fixtures for
  coexistence with ready **#1663** (`sent_at` on sent/delivered);
- stamp `last_event_at` on the delivered success fixture for coexistence with
  draft **#1341** (webhook-terminal `last_event_at`);
- stamp `last_error` and `last_event_at` on the failed success fixture for
  coexistence with ready **#1661** and draft **#1341**.

Leave bounced / complained / suppressed / cancelled alone (#1342 / #1357).
Hosted writers INSERT draft/approved and preserve approval time on UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1337**.

Deploy the additive migration before hosted use.
