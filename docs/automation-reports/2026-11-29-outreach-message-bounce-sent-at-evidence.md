# Outreach message bounce/complaint sent_at evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints only require `approved_at` when `outreach_messages.status = 'approved'`. Tip #1328 closes null `sent_at` on sent / delivered INSERT only. Tips #1341 / #1342 close null `last_event_at` / blank `last_error` on bounce / complaint / suppression INSERT paths. Hosted send UPDATEs stamp `sent_at` before webhook UPDATEs into `bounced` / `complained` (preserving send time). Direct INSERT can still mint `bounced` / `complained` with null `sent_at` — a terminal provider claim that was never sent.

## Change

- Domain: `validateOutreachMessageBounceSentAtEvidence` → `missing_sent_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-timestamp CHECK)
- Preserves draft / sent / delivered / failed / suppressed / cancelled inserts and webhook UPDATEs
- Alone-OK vs tip stacks #1263–#1349 (sibling of #1328 sent/delivered sent_at; orthogonal to #1341 last_event_at / #1342 last_error)
- Soft contested merge: fail fixtures stamp `last_event_at` and non-blank `last_error` so #1341 / #1342 do not shadow this tip’s exact error; #1341 / #1342 bounce / complaint success fixtures that omit `sent_at` need the send timestamp once this lands

## Verification

- `npm run typecheck`
- focused bounce sent_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- suppressed / cancelled / failed / send_unknown without `sent_at` under this tip
- sent / delivered without `sent_at` (#1328)
- bounce / complaint without `last_event_at` (#1341)
- bounce / complaint / suppression without `last_error` (#1342)
