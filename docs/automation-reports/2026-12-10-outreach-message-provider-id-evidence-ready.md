# Ready cut: outreach message sent/delivered provider_message_id evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-provider-id-evidence-ready`  
Ready re-cut of draft **#1352**

## Gap

Soft constraints do not require `provider_message_id` when
`outreach_messages.status` is `sent` or `delivered`. Tip #1328 / ready #1663
closes null `sent_at` on sent / delivered INSERT only; tip #1337 / ready
#1665 closes null `approved_at` on sent / delivered INSERT only; tip #1341 /
ready #1666 closes null `last_event_at` on delivered INSERT paths. Tip #1353
/ ready #1682 closes null / blank `provider_message_id` on bounced /
complained INSERT only; tip #1354 / ready #1681 closes null / blank
`provider_message_id` on suppressed INSERT only. Hosted send stamps
`provider_message_id` together with `sent`, and webhook UPDATEs into
`delivered` preserve that id. Direct INSERT can still mint `sent` /
`delivered` with null or blank `provider_message_id` — a terminal send claim
that was never accepted by the provider.

## Change

- Domain helper `validateOutreachMessageProviderIdEvidence`
  (`missing_provider_message_id`)
- Additive migration
  `20261210150000_outreach_message_provider_id_evidence.sql`
  (forward-dated past `20261210140000` bounce provider_message_id tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-provider-id CHECK
- Preserves draft / failed / send_unknown / bounce / complaint / suppression /
  cancelled inserts and mark-sent UPDATEs
- pgTAP plan=12 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1352** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1682. Soft contested merge:

- stamp `sent_at`, `approved_at`, and (for delivered) `last_event_at` on
  sent / delivered fail fixtures for coexistence with #1328 / ready #1663 /
  #1337 / ready #1665 / #1341 / ready #1666
- stamp `last_error` and `last_event_at` on failed leave-alone for
  coexistence with #1326 / ready #1661 / #1341 / ready #1666
- stamp `last_error` on send_unknown leave-alone for coexistence with #1326 /
  ready #1661

Leave bounced / complained without `provider_message_id` under #1353 /
ready #1682. Leave suppressed without `provider_message_id` under #1354 /
ready #1681. Leave deterministic_fallback openai `model_name` alone under
#1359 / ready #1679. UPDATE escapes remain allowed (INSERT-only). Once this
lands, sibling sent / delivered leave-alone or success fixtures that omit
`provider_message_id` need the provider identity.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=12 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1352**.

Deploy the additive migration before hosted use.
