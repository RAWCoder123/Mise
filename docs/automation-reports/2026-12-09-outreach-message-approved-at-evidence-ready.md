# Soft-seq ready cut: outreach message sent/delivered approved_at evidence

Date: 2026-12-25  
Alone-OK / main tip superseded: **#1665** (draft **#1337**)  
Soft-seq ready branch: `cursor/mise-outreach-message-approved-at-evidence-soft-seq-ready`  
Stacked on tip **#1809** (`cursor/mise-outreach-message-sent-at-evidence-soft-seq-ready`)

## Gap

`public.outreach_messages.approved_at` is nullable so draft / failed /
send_unknown / cancelled rows can omit approval time. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip #1809 closes null
`sent_at` on sent/delivered INSERT only. Hosted send transitions preserve
`approved_at` on UPDATE into `sent`, but direct / service_role inserts can
still mint `sent` or `delivered` messages with null `approved_at`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261210550000_outreach_message_approved_at_evidence.sql`
  (renamed past tip #1809 `20261210540000` sent_at evidence)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Draft / failure inserts and mark-sent UPDATEs remain allowed
- pgTAP plan derived from assertion call sites in source

## Soft-seq

Cherry-pick of alone-OK **#1665** / draft **#1337** onto tip **#1809**. Soft
contested merge:

- stamp `provider_message_id` and `sent_at` on null-reject and success
  sent fixtures for tip **#1775** / **#1809**;
- stamp `provider_message_id`, `sent_at`, and `last_event_at` on null-reject
  and success delivered fixtures for tip **#1775** / **#1809** / **#1808**;
- stamp `last_error` and `last_event_at` on the failed leave-alone for tip
  **#1806** / **#1808**.

Tip sibling leave-alones already stamp `approved_at` — no dual leave-alone
fixture flip. Leave bounced / complained / suppressed / cancelled /
send_unknown alone. Hosted writers INSERT draft/approved and preserve
approval time on UPDATE.

## Close when merged

Close alone-OK **#1665** and draft **#1337**. Do not also merge those.

Suggested merge order: … → **#1809** → this soft-seq PR.

Deploy the additive migration before hosted use.
