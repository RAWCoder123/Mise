# Ready cut: outreach message failed/send_unknown last_error evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-failure-evidence-ready`  
Ready re-cut of draft **#1326**

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered rows can omit failure text. Soft table constraints
only require `approved_at` when `status = 'approved'`. Hosted fail and
`send_unknown` transitions stamp a bounded reason on UPDATE, but direct /
service_role inserts can still mint `failed` or `send_unknown` messages with
null or blank `last_error`. Authenticated client DML is already revoked;
service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageFailureEvidence`
  (`missing_last_error`)
- Additive migration
  `20261209170000_outreach_message_failure_evidence.sql`
  (forward-dated past `20261209160000` Gmail connected sender tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / sent inserts and failure UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1326** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1660. Sibling of supplier-email delivery
failure evidence (#1652 / draft #1323) and outreach suppression-error tip
(#1342). Soft contested merge:

- stamp `last_event_at` on the failed success fixture for coexistence with
  draft **#1341** (webhook-terminal `last_event_at`);
- stamp `approved_at` on the sent success fixture for coexistence with draft
  **#1337** (`approved_at` on sent/delivered).

Leave bounced / complained / suppressed / cancelled alone (#1342 / #1357).
No main fixture INSERTs a successful failed/send_unknown row without failure
text. Hosted writers INSERT draft/approved and stamp failure evidence on
UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1326**.

Deploy the additive migration before hosted use.
