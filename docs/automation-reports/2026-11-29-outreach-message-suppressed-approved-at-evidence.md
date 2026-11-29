# Outreach message suppressed approved_at evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints only require `approved_at` when `outreach_messages.status = 'approved'`. Tip #1337 closes null `approved_at` on sent / delivered INSERT only; tip #1339 closes null `approved_at` on sending INSERT only; tip #1351 closes null `approved_at` on bounced / complained INSERT only. Tips #1341 / #1342 / #1354 / #1355 close `last_event_at` / `last_error` / `provider_message_id` / `sent_at` on suppressed INSERT paths. Hosted approval stamps `approved_at` before send, and webhook UPDATEs into `suppressed` preserve that approval time. Pre-send unsubscribe / cancel paths set draft / approved messages to cancelled, not suppressed. Direct INSERT can still mint `suppressed` with null `approved_at` — a terminal provider claim that was never approved for send.

## Change

- Domain: `validateOutreachMessageSuppressedApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- Preserves draft / bounced / complained / failed / send_unknown / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1355 (sibling of #1351 bounce/complaint approved_at and #1355 suppressed sent_at; orthogonal to #1341 last_event_at / #1342 last_error / #1354 provider_message_id)
- Soft contested merge: fail fixtures stamp `sent_at`, `last_event_at`, non-blank `last_error`, and non-empty `provider_message_id` so #1355 / #1341 / #1342 / #1354 do not shadow this tip’s exact error; #1355 / #1341 / #1342 / #1354 suppressed leave-alone or success fixtures that omit `approved_at` need the approval timestamp once this lands

## Verification

- `npm run typecheck`
- focused suppressed approved_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- bounced / complained without `approved_at` (#1351)
- cancelled / failed / send_unknown without `approved_at` under this tip
- sent / delivered without `approved_at` (#1337)
- sending without `approved_at` (#1339)
- suppressed without `sent_at` (#1355)
- suppressed without `last_event_at` (#1341)
- suppressed without `last_error` (#1342)
- suppressed without `provider_message_id` (#1354)
