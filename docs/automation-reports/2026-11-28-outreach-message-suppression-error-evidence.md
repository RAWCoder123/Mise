# Outreach message suppression error evidence INSERT tip (2026-11-28)

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered / cancelled rows can omit reason text. Soft table
constraints only require `approved_at` when `status = 'approved'`. Tip #1326
closes null / blank `last_error` on failed / send_unknown INSERT only; tip
#1341 closes null `last_event_at` on delivered / bounced / complained /
failed / suppressed INSERT only. Hosted outreach-webhook stamps `last_error`
on UPDATE into bounced / complained / suppressed, but direct / service_role
inserts can still mint those statuses with null or blank `last_error`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Change

- Domain: `validateOutreachMessageSuppressionErrorEvidence` → `missing_last_error`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-error CHECK)
- pgTAP plan = 11 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1341, including outreach message failure
last_error (#1326) and last_event_at (#1341). Soft contested merge: #1341
bounced / complained / suppressed success fixtures that omit `last_error`
need the reason once this lands. Leave delivered / failed / send_unknown /
cancelled alone — delivered webhook stamps only `last_event_at`; failed /
send_unknown stay with #1326; cancelled is not a provider suppression event.

## Verification

- `npm run typecheck`
- focused outreach-message suppression-error suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker `npm run supabase:test` when available
