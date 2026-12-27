# Soft-seq ready: outreach message bounce/complaint provider_message_id evidence

Date: 2026-12-20 21:00Z  
Baseline tip: **#1773** `cursor/mise-outreach-message-bounce-sent-at-evidence-soft-seq-ready` @ `ae8f59e4`  
Branch: `cursor/mise-outreach-message-bounce-provider-id-evidence-soft-seq-ready`  
Alone-OK superseded: **#1682** (`cursor/mise-outreach-message-bounce-provider-id-evidence-ready`)  
Draft tip superseded: **#1353**

## Gap

Soft constraints do not require `provider_message_id` when
`outreach_messages.status` is `bounced` or `complained`. Tip #1352 closes
null / blank `provider_message_id` on sent / delivered INSERT only; tip
#1354 / ready #1681 closes null / blank `provider_message_id` on suppressed
INSERT only. Soft-seq tip #1773 / ready #1686 closes null `sent_at` on bounce /
complaint INSERT. Hosted send stamps `provider_message_id` with `sent`, and
the outreach webhook finds the row by that id before UPDATEing into
`bounced` / `complained`. Direct INSERT can still mint bounce / complaint
rows with null / blank provider identity — a terminal provider claim that
never recorded acceptance identity.

## Soft-seq recon

Cherry-picked `4d79c8ed294aba93` onto tip `#1773` with clean auto-merge
(zero file overlap with tip bounce/complaint `sent_at`, ordered purchase
recommendation, purchase-line recorded_by / supersede-target / credit-memo /
credit-link / consistency_flags surfaces). Migration renamed forward from
`20261210140000` → `20261210210000_outreach_message_bounce_provider_id_evidence.sql`
so it sorts after tip
`20261210200000_outreach_message_bounce_sent_at_evidence.sql`. Tip already
owns the bounce/complaint `sent_at` BEFORE INSERT trigger; this tip adds a
sibling provider-identity BEFORE INSERT trigger with a distinct exact error.
Fail fixtures already stamp `sent_at` so #1773 cannot shadow this tip's
exact error.

## Changes

- Domain helper `validateOutreachMessageBounceProviderIdEvidence`
  (`missing_provider_message_id`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-provider-id CHECK — tip stays INSERT-only and leaves draft /
  failure / cancelled / suppressed inserts and webhook UPDATEs alone)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageBounceProviderIdEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **42**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1073 total / 1066 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK ready **#1682**
- Draft **#1353**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1773** → **this PR**.

## Out of scope

- sent/delivered without `provider_message_id` (#1352 / #1683)
- suppressed without `provider_message_id` (#1354 / #1681)
- cancelled/failed/send_unknown without `provider_message_id`
- bounce/complaint `approved_at` (#1351), `last_event_at` (#1341/#1666),
  `last_error` (#1342)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1773

Deploy the additive migration before hosted use.
