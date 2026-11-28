# Outreach message last_event_at evidence (2026-11-28)

## Gap

`public.outreach_messages.last_event_at` is nullable for draft / approved /
sending / sent / send_unknown / cancelled rows. Soft constraints do not require
`last_event_at` when `status` is delivered / bounced / complained / failed /
suppressed. Tips #1328 / #1337 close null `sent_at` / `approved_at` on
sent/delivered INSERT only; tip #1326 closes null `last_error` on
failed/send_unknown INSERT only. Direct / service_role inserts can mint
webhook-terminal statuses with `last_event_at` null. Hosted outreach-webhook
already stamps `last_event_at` on UPDATE into those statuses. Authenticated
client DML is revoked; draft writers INSERT draft/approved then stamp event
time on UPDATE.

## Change

- Domain: `validateOutreachMessageLastEventAtEvidence` → `missing_last_event_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-timestamp CHECK)
- pgTAP plan = 12 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1340, including outreach message sent_at
(#1328), failure last_error (#1326), approved_at on sent/delivered (#1337),
and approved_at on sending (#1339). Soft contested merge: #1328 / #1337
delivered success fixtures and #1326 failed success fixtures that omit
`last_event_at` need the event timestamp once this lands. Leave sent /
send_unknown / cancelled alone — those paths do not require a provider
delivery event stamp on INSERT. Draft writer unaffected. Webhook UPDATEs
remain allowed.

## Verification

- `npm run typecheck` — passed
- focused last_event_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
