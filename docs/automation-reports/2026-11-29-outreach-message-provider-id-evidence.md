# Outreach message sent/delivered provider_message_id evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints do not require `provider_message_id` when `outreach_messages.status` is `sent` or `delivered`. Tip #1328 closes null `sent_at` on sent / delivered INSERT only; tip #1337 closes null `approved_at` on sent / delivered INSERT only; tip #1341 closes null `last_event_at` on delivered INSERT paths. Hosted send stamps `provider_message_id` together with `sent`, and webhook UPDATEs into `delivered` preserve that id. Direct INSERT can still mint `sent` / `delivered` with null or blank `provider_message_id` — a terminal send claim that was never accepted by the provider.

## Change

- Domain: `validateOutreachMessageProviderIdEvidence` → `missing_provider_message_id`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-provider-id CHECK)
- Preserves draft / failed / send_unknown / bounce / complaint / suppression / cancelled inserts and mark-sent UPDATEs
- Alone-OK vs tip stacks #1263–#1351 (sibling of #1328 sent_at and #1337 approved_at on sent/delivered; orthogonal to #1341 last_event_at and #1351 bounce approved_at)
- Soft contested merge: fail fixtures stamp `sent_at`, `approved_at`, and (for delivered) `last_event_at` so #1328 / #1337 / #1341 do not shadow this tip’s exact error; #1328 / #1337 / #1341 / #1351 sent / delivered success fixtures that omit `provider_message_id` need the provider id once this lands

## Verification

- `npm run typecheck`
- focused provider_message_id suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- failed / send_unknown / bounced / complained / suppressed / cancelled without `provider_message_id`
- draft / approved / sending without `provider_message_id`
- sent / delivered without `sent_at` (#1328)
- sent / delivered without `approved_at` (#1337)
- delivered without `last_event_at` (#1341)
- bounce / complaint without `approved_at` (#1351)
