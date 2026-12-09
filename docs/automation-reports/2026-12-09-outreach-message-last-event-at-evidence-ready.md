# Ready cut: outreach message webhook-terminal last_event_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-last-event-at-evidence-ready`  
Ready re-cut of draft **#1341**

## Gap

`public.outreach_messages.last_event_at` is nullable so draft / approved /
sending / sent / send_unknown / cancelled rows can omit provider event time.
Soft table constraints do not require `last_event_at` for delivered / bounced /
complained / failed / suppressed. Tip #1328 / ready #1663 closes null
`sent_at` on sent/delivered INSERT; tip #1337 / ready #1665 closes null
`approved_at` on sent/delivered INSERT; tip #1326 / ready #1661 closes null
`last_error` on failed/send_unknown INSERT. Hosted outreach-webhook stamps
`last_event_at` on UPDATE into webhook-terminal statuses, but direct /
service_role inserts can still mint those statuses with null `last_event_at`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageLastEventAtEvidence`
  (`missing_last_event_at`)
- Additive migration
  `20261209220000_outreach_message_last_event_at_evidence.sql`
  (forward-dated past `20261209210000` outreach message approved_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / sent / cancelled inserts and webhook UPDATEs remain allowed
- pgTAP plan=12 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1341** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1665. Sibling of outreach message sent_at
evidence (#1328 / ready #1663), approved_at evidence (#1337 / ready #1665),
and failure evidence (#1326 / ready #1661). Soft contested merge:

- stamp `sent_at` and `approved_at` on null-reject and success delivered
  fixtures, plus sent success and UPDATE base rows, for coexistence with ready
  **#1663** and **#1665**;
- stamp `last_error` on failed null-reject and bounced success fixtures for
  coexistence with ready **#1661**.

Leave sent / send_unknown / cancelled alone — those paths do not require a
provider delivery event stamp on INSERT. Hosted writers INSERT draft/approved
and stamp event time on webhook UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=12 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1341**.

Deploy the additive migration before hosted use.
