# Ready cut: outreach message suppressed approved_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-suppressed-approved-at-evidence-ready`  
Ready re-cut of draft **#1356**

## Gap

Soft constraints only require `approved_at` when
`outreach_messages.status = 'approved'`. Tip #1337 / ready #1665 closes null
`approved_at` on sent / delivered INSERT only; tip #1339 closes null
`approved_at` on sending INSERT only; tip #1351 closes null `approved_at` on
bounced / complained INSERT only. Tips #1341 / #1342 / #1354 / #1355 close
`last_event_at` / `last_error` / `provider_message_id` / `sent_at` on
suppressed INSERT paths. Hosted approval stamps `approved_at` before send, and
webhook UPDATEs into `suppressed` preserve that approval time. Pre-send
unsubscribe / cancel paths set draft / approved messages to cancelled, not
suppressed. Direct INSERT can still mint `suppressed` with null `approved_at`
— a terminal provider claim that was never approved for send.

## Change

- Domain helper `validateOutreachMessageSuppressedApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261210240000_outreach_message_suppressed_approved_at_evidence.sql`
  (soft-seq renamed past tip `20261210230000` suppressed provider_message_id)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Preserves draft / bounced / complained / failed / send_unknown / cancelled
  inserts and webhook UPDATEs
- pgTAP plan=12 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1356** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1679. Soft contested merge:

- stamp `sent_at`, `last_event_at`, non-blank `last_error`, and non-empty
  `provider_message_id` on suppressed fail fixtures for coexistence with
  #1355 / #1341 / ready #1666 / #1342 / #1354
- stamp `last_error` and `last_event_at` on failed leave-alone for
  coexistence with #1326 / ready #1661 / #1341 / ready #1666
- stamp `last_error` on cancelled leave-alone for coexistence with #1357 /
  ready #1678
- stamp `provider_message_id`, `sent_at`, and `approved_at` on the sent base
  row used for the webhook UPDATE escape for #1352 / #1328 / ready #1663 /
  #1337 / ready #1665

Leave bounced / complained under #1351. Leave cancelled / failed /
send_unknown without `approved_at` under this tip. Leave
deterministic_fallback openai `model_name` alone under #1359 / ready #1679.
Once this lands, sibling suppressed leave-alone or success fixtures that omit
`approved_at` need the approval timestamp.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=12 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1356**.

Deploy the additive migration before hosted use.
