# Ready cut: outreach message bounce/complaint sent_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-bounce-sent-at-evidence-ready`  
Ready re-cut of draft **#1350**

## Gap

Soft constraints only require `approved_at` when
`outreach_messages.status = 'approved'`. Tip #1328 / ready #1663 closes null
`sent_at` on sent / delivered INSERT only; tip #1355 closes null `sent_at` on
suppressed INSERT only. Tips #1341 / ready #1666 / #1342 / #1351 / #1353 /
ready #1682 close `last_event_at` / `last_error` / `approved_at` /
`provider_message_id` on bounce / complaint INSERT paths. Hosted send UPDATEs
stamp `sent_at` before webhook UPDATEs into `bounced` / `complained`
(preserving send time). Direct INSERT can still mint bounce / complaint rows
with null `sent_at` — a terminal provider claim that was never sent.

## Change

- Domain helper `validateOutreachMessageBounceSentAtEvidence`
  (`missing_sent_at`)
- Additive migration
  `20261210180000_outreach_message_bounce_sent_at_evidence.sql`
  (forward-dated past `20261210170000` paused campaign activated_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Preserves draft / sent / delivered / failed / send_unknown / suppressed /
  cancelled inserts and webhook UPDATEs
- pgTAP plan=12 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1350** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1685. Soft contested merge:

- stamp `provider_message_id`, `approved_at`, `last_event_at`, and non-blank
  `last_error` on bounce / complaint fail fixtures for coexistence with
  #1353 / ready #1682 / #1351 / #1341 / ready #1666 / #1342
- stamp `provider_message_id`, `sent_at`, `approved_at`, `last_error`, and
  `last_event_at` on suppressed leave-alone for coexistence with #1354 /
  ready #1681 / #1355 / ready #1680 / #1341 / #1342 / #1666
- stamp `last_error` on cancelled leave-alone for coexistence with #1357 /
  ready #1678
- stamp `provider_message_id`, `sent_at`, and `approved_at` on the sent base
  rows used for leave-alone and webhook UPDATE escapes for #1352 / ready
  #1683 / #1328 / ready #1663 / #1337 / ready #1665

Leave suppressed alone under this tip's own `sent_at` boundary once sibling
stamps are present. Leave cancelled / failed / send_unknown without `sent_at`
under this tip. Leave deterministic_fallback openai `model_name` alone under
#1359 / ready #1679. Once this lands, sibling bounce / complaint leave-alone
or success fixtures that omit `sent_at` need the send timestamp.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=12 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1350**.

Deploy the additive migration before hosted use.
