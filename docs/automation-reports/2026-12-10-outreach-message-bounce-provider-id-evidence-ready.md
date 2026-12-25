# Ready cut: outreach message bounce/complaint provider_message_id evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-bounce-provider-id-evidence-ready`  
Ready re-cut of draft **#1353**

## Gap

Soft constraints do not require `provider_message_id` when
`outreach_messages.status` is `bounced` or `complained`. Tip #1352 closes
null / blank `provider_message_id` on sent / delivered INSERT only; tip
#1354 / ready #1681 closes null / blank `provider_message_id` on suppressed
INSERT only. Tips #1341 / ready #1666 / #1342 / #1350 / #1351 close
`last_event_at` / `last_error` / `sent_at` / `approved_at` on bounce /
complaint INSERT paths. Hosted send stamps `provider_message_id` with
`sent`, and the outreach webhook finds the row by that id before UPDATEing
into `bounced` / `complained`. Direct INSERT can still mint bounce /
complaint rows with null / blank provider identity.

## Change

- Domain helper `validateOutreachMessageBounceProviderIdEvidence`
  (`missing_provider_message_id`)
- Additive migration
  `20261210140000_outreach_message_bounce_provider_id_evidence.sql`
  (forward-dated past `20261210130000` suppressed provider_message_id tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-provider-id CHECK
- Preserves draft / sent / delivered / failed / send_unknown / suppressed /
  cancelled inserts and webhook UPDATEs
- pgTAP plan=12 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1353** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1681. Soft contested merge:

- stamp `sent_at`, `approved_at`, `last_event_at`, and non-blank `last_error`
  on bounce / complaint fail fixtures for coexistence with #1350 / #1351 /
  #1341 / ready #1666 / #1342
- stamp `provider_message_id`, `sent_at`, `approved_at`, `last_error`, and
  `last_event_at` on suppressed leave-alone for coexistence with #1354 /
  ready #1681 / #1355 / ready #1680 / #1341 / #1342 / #1666
- stamp `last_error` on cancelled leave-alone for coexistence with #1357 /
  ready #1678
- stamp `provider_message_id`, `sent_at`, and `approved_at` on the sent base
  rows used for webhook UPDATE escapes for #1352 / #1328 / ready #1663 /
  #1337 / ready #1665

Leave sent / delivered without `provider_message_id` under #1352. Leave
cancelled / failed / send_unknown without `provider_message_id` under this
tip. Leave deterministic_fallback openai `model_name` alone under #1359 /
ready #1679. Once this lands, sibling bounce / complaint leave-alone or
success fixtures that omit `provider_message_id` need the provider identity.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=12 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1353**.

Deploy the additive migration before hosted use.
