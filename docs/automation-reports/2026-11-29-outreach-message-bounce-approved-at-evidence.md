# Outreach message bounce/complaint approved_at evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints only require `approved_at` when `outreach_messages.status = 'approved'`. Tip #1337 closes null `approved_at` on sent / delivered INSERT only; tip #1339 closes null `approved_at` on sending INSERT only. Tips #1341 / #1342 / #1350 close `last_event_at` / `last_error` / `sent_at` on bounce / complaint INSERT paths. Hosted approval stamps `approved_at` before send, and webhook UPDATEs into `bounced` / `complained` preserve that approval time. Direct INSERT can still mint `bounced` / `complained` with null `approved_at` — a terminal provider claim that was never approved for send.

## Change

- Domain: `validateOutreachMessageBounceApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- Preserves draft / sent / delivered / failed / suppressed / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1350 (sibling of #1337 sent/delivered approved_at and #1339 sending approved_at; orthogonal to #1350 sent_at / #1341 last_event_at / #1342 last_error)
- Soft contested merge: fail fixtures stamp `sent_at`, `last_event_at`, and non-blank `last_error` so #1350 / #1341 / #1342 do not shadow this tip’s exact error; #1350 / #1341 / #1342 bounce / complaint success fixtures that omit `approved_at` need the approval timestamp once this lands

## Verification

- `npm run typecheck`
- focused bounce approved_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- suppressed / cancelled / failed / send_unknown without `approved_at` under this tip
- sent / delivered without `approved_at` (#1337)
- sending without `approved_at` (#1339)
- bounce / complaint without `sent_at` (#1350)
- bounce / complaint without `last_event_at` (#1341)
- bounce / complaint / suppression without `last_error` (#1342)
