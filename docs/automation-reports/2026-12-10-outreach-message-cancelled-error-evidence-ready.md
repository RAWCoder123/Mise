# Ready cut: outreach message cancelled last_error evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-cancelled-error-evidence-ready`  
Ready re-cut of draft **#1357**

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered rows can omit failure text. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1326 / ready #1661
closes null / blank `last_error` on failed / send_unknown INSERT only. Tip
#1342 closes null / blank `last_error` on bounced / complained / suppressed
INSERT only. Hosted cancel transitions stamp a bounded reason on UPDATE, but
direct / service_role inserts can still mint `cancelled` messages with null or
blank `last_error`. Authenticated client DML is already revoked; service_role
retains INSERT.

## Change

- Domain helper `validateOutreachMessageCancelledErrorEvidence`
  (`missing_last_error`)
- Additive migration
  `20261210100000_outreach_message_cancelled_error_evidence.sql`
  (forward-dated past `20261210090000` outreach lead verified_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / sent / failed inserts and cancellation UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1357** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1677. Soft contested merge:

- stamp `provider_message_id`, `sent_at`, and `approved_at` on the sent
  leave-alone fixture for coexistence with #1352 / #1328 / ready #1663 /
  #1337 / ready #1665;
- stamp `last_error` and `last_event_at` on the failed leave-alone fixture for
  coexistence with #1326 / ready #1661 / #1341 / ready #1666.

Leave failed / send_unknown under #1326 / #1661. Leave bounced / complained /
suppressed under #1342. No main fixture INSERTs a successful cancelled row
without reason text. Hosted writers INSERT draft/approved and stamp
cancellation evidence on UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1357**.

Deploy the additive migration before hosted use.
