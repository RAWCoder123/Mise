# Soft-seq ready: outreach message bounce/complaint sent_at evidence

Date: 2026-12-20 20:00Z  
Baseline tip: **#1772** `cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-soft-seq-ready` @ `0283922d`  
Branch: `cursor/mise-outreach-message-bounce-sent-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1686** (`cursor/mise-outreach-message-bounce-sent-at-evidence-ready`)  
Draft tip superseded: **#1350**

## Gap

Soft constraints only require `approved_at` when
`outreach_messages.status = 'approved'`. Tip #1328 / ready #1663 closes null
`sent_at` on sent / delivered INSERT only; tip #1355 closes null `sent_at` on
suppressed INSERT only. Hosted send UPDATEs stamp `sent_at` before webhook
UPDATEs into `bounced` / `complained`. Direct INSERT can still mint bounce /
complaint rows with null `sent_at` — a terminal provider claim that was never
sent.

## Soft-seq recon

Cherry-picked `277e3600186e32b9cdeb47fd54849226dc3b5658` onto tip `#1772` with
clean auto-merge (zero file overlap with tip ordered purchase recommendation /
purchase-line recorded_by / supersede-target / credit-memo / credit-link /
consistency_flags surfaces). Migration renamed forward from
`20261210180000` → `20261210200000_outreach_message_bounce_sent_at_evidence.sql`
so it sorts after tip
`20261210190000_ordered_purchase_recommendation_supplier_order_evidence.sql`.
Tip has no competing outreach_messages BEFORE INSERT tips.

## Changes

- Domain helper `validateOutreachMessageBounceSentAtEvidence`
  (`missing_sent_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — tip stays INSERT-only and leaves draft /
  failure / cancelled / suppressed inserts and webhook UPDATEs alone)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageBounceSentAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **42**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1069 total / 1062 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK ready **#1686**
- Draft **#1350**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1772** → **this PR**.

## Out of scope

- sent/delivered without `sent_at` (#1328 / #1663)
- suppressed without `sent_at` under this tip once sibling stamps are present (#1355)
- cancelled/failed/send_unknown without `sent_at`
- bounce/complaint `provider_message_id` (#1353/#1682), `approved_at` (#1351),
  `last_event_at` (#1341/#1666), `last_error` (#1342)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1772

Deploy the additive migration before hosted use.
