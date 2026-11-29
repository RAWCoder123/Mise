# Outreach message suppressed provider_message_id evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints do not require `provider_message_id` when `outreach_messages.status` is `suppressed`. Tip #1352 closes null / blank `provider_message_id` on sent / delivered INSERT only. Tip #1353 closes null / blank `provider_message_id` on bounced / complained INSERT only. Tips #1341 / #1342 close last_event_at / last_error on suppressed INSERT paths. Hosted send stamps `provider_message_id` with `sent`, and the outreach webhook finds the row by that id before UPDATEing into `suppressed` for `email.suppressed` → `provider_suppression`. Direct INSERT can still mint `suppressed` with null or blank `provider_message_id` — a terminal provider claim that was never accepted by the provider.

## Change

- Domain: `validateOutreachMessageSuppressedProviderIdEvidence` → `missing_provider_message_id`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-provider-id CHECK)
- Preserves draft / bounced / complained / failed / send_unknown / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1353 (sibling of #1353 provider_message_id on bounce/complaint; orthogonal to #1352 sent/delivered provider_message_id, #1341 last_event_at, #1342 last_error)
- Soft contested merge: fail fixtures stamp `last_event_at` and non-blank `last_error` so #1341 / #1342 do not shadow this tip’s exact error; #1341 / #1342 / #1353 suppressed leave-alone or success fixtures that omit `provider_message_id` need the provider id once this lands

## Verification

- `npm run typecheck`
- focused suppressed provider_message_id suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- bounced / complained without `provider_message_id` (#1353)
- sent / delivered without `provider_message_id` (#1352)
- cancelled / failed / send_unknown without `provider_message_id`
- draft / approved / sending without `provider_message_id`
- suppressed without `last_event_at` (#1341)
- suppressed without `last_error` (#1342)
- suppressed without `sent_at` / `approved_at` (later twins of #1350 / #1351)
