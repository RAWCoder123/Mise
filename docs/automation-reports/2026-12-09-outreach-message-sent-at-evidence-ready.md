# Ready cut: outreach message sent/delivered sent_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-sent-at-evidence-ready`  
Ready re-cut of draft **#1328**

## Gap

`public.outreach_messages.sent_at` is nullable so draft / approved /
sending / failed / send_unknown rows can omit send time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Hosted send transitions
stamp `sent_at` on UPDATE into `sent`, but direct / service_role inserts can
still mint `sent` or `delivered` messages with null `sent_at`. Authenticated
client DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageSentAtEvidence`
  (`missing_sent_at`)
- Additive migration
  `20261209190000_outreach_message_sent_at_evidence.sql`
  (forward-dated past `20261209180000` outreach agent-run failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / failure inserts and mark-sent UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1328** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1662. Sibling of outreach message failure
evidence (#1326 / ready #1661) and supplier-order sent_at evidence
(#1319 / ready #1641). Soft contested merge:

- stamp `approved_at` on sent and delivered success fixtures for coexistence
  with draft **#1337** (`approved_at` on sent/delivered);
- stamp `last_event_at` on the delivered success fixture for coexistence with
  draft **#1341** (webhook-terminal `last_event_at`);
- stamp `last_error` and `last_event_at` on the failed success fixture for
  coexistence with ready **#1661** and draft **#1341**.

Leave bounced / complained / suppressed / cancelled alone (#1342 / #1357).
No main fixture INSERTs a successful sent/delivered row without `sent_at`.
Hosted writers INSERT draft/approved and stamp send time on UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1328**.

Deploy the additive migration before hosted use.
