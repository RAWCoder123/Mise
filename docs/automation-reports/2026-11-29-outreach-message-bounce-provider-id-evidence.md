# Outreach message bounce/complaint provider_message_id evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints do not require `provider_message_id` when `outreach_messages.status` is `bounced` or `complained`. Tip #1352 closes null / blank `provider_message_id` on sent / delivered INSERT only. Tips #1341 / #1342 / #1350 / #1351 close last_event_at / last_error / sent_at / approved_at on bounce / complaint INSERT paths. Hosted send stamps `provider_message_id` with `sent`, and the outreach webhook finds the row by that id before UPDATEing into `bounced` / `complained`. Direct INSERT can still mint `bounced` / `complained` with null or blank `provider_message_id` — a terminal provider claim that was never accepted by the provider.

## Change

- Domain: `validateOutreachMessageBounceProviderIdEvidence` → `missing_provider_message_id`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-provider-id CHECK)
- Preserves draft / sent / delivered / failed / send_unknown / suppressed / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1352 (sibling of #1352 provider_message_id on sent/delivered; orthogonal to #1350 bounce sent_at, #1351 bounce approved_at, #1341 last_event_at, #1342 last_error)
- Soft contested merge: fail fixtures stamp `sent_at`, `approved_at`, `last_event_at`, and non-blank `last_error` so #1350 / #1351 / #1341 / #1342 do not shadow this tip’s exact error; #1350 / #1351 / #1341 / #1342 bounce / complaint success fixtures that omit `provider_message_id` need the provider id once this lands

## Verification

- `npm run typecheck`
- focused bounce provider_message_id suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- suppressed / cancelled / failed / send_unknown without `provider_message_id`
- draft / approved / sending / sent / delivered without `provider_message_id` (sent / delivered owned by #1352)
- bounce / complaint without `sent_at` (#1350)
- bounce / complaint without `approved_at` (#1351)
- bounce / complaint without `last_event_at` (#1341)
- bounce / complaint without `last_error` (#1342)
