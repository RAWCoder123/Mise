# Outreach message suppressed sent_at evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints only require `approved_at` when `outreach_messages.status = 'approved'`. Tip #1328 closes null `sent_at` on sent / delivered INSERT only. Tip #1350 closes null `sent_at` on bounced / complained INSERT only. Tips #1341 / #1342 / #1354 close last_event_at / last_error / provider_message_id on suppressed INSERT paths. Hosted send UPDATEs stamp `sent_at` before webhook UPDATEs into `suppressed` (preserving send time). Pre-send unsubscribe / cancel paths set draft / approved messages to `cancelled`, not `suppressed`. Direct INSERT can still mint `suppressed` with null `sent_at` — a terminal provider claim that was never sent.

## Change

- Domain: `validateOutreachMessageSuppressedSentAtEvidence` → `missing_sent_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-timestamp CHECK)
- Preserves draft / bounced / complained / failed / send_unknown / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1354 (sibling of #1350 bounce/complaint sent_at; orthogonal to #1328 sent/delivered sent_at, #1341 last_event_at, #1342 last_error, #1354 provider_message_id)
- Soft contested merge: fail fixtures stamp `last_event_at`, non-blank `last_error`, and non-empty `provider_message_id` so #1341 / #1342 / #1354 do not shadow this tip’s exact error; #1341 / #1342 / #1350 / #1354 suppressed leave-alone or success fixtures that omit `sent_at` need the send timestamp once this lands

## Verification

- `npm run typecheck`
- focused suppressed sent_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- bounced / complained without `sent_at` (#1350)
- sent / delivered without `sent_at` (#1328)
- cancelled / failed / send_unknown without `sent_at`
- suppressed without `last_event_at` (#1341)
- suppressed without `last_error` (#1342)
- suppressed without `provider_message_id` (#1354)
- suppressed without `approved_at` (later twin of #1351)
