# Soft-seq ready cut: supplier order provider_message_id padded identity

Date: 2026-12-29 14:00Z  
Alone-OK / main tip superseded: **#1492** (ready re-cut of **#1399**)  
Soft-seq ready PR branch: `cursor/mise-supplier-order-provider-message-padded-soft-seq-ready`  
Stacked on tip **#1909** @ `3868302b` (`cursor/mise-supplier-email-delivery-provider-message-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `140f5390` → `30162d1b` + migration rename `2fed4a20`

## Gap

`public.supplier_orders.provider_message_id` is nullable and bounded only by
`length(...) between 1 and 512` on current main (no trim-equality). That CHECK
accepts whitespace-only values and does not require trim-equality. The partial
unique index on `(restaurant_id, email_provider, provider_message_id)` where
`provider_message_id is not null` therefore accepts a padded twin beside an
unpadded row.

Hosted Gmail finalize validates length and control characters but does not
btrim before UPDATE. The Edge send path passes provider message ids through
without trim. Trusted direct service_role inserts/updates, fixtures, and future
writers can still stamp leading/trailing spaces and invent a parallel
provider-message identity. Idempotent already-sent replay and restaurant-scoped
duplicate-send protection that key exact `provider_message_id` can then miss the
forged twin or collide on conflict.

This tip fails closed at the database boundary for every insert and update path
when a non-null `provider_message_id` retains leading/trailing whitespace. Null
remains a valid draft/unsent state. Length and cntrl bounds stay with the
existing CHECK / ASCII-C pin (#445). Claim / finalize RPCs and Edge send are not
rewritten.

## Soft-seq recon

- Cherry-pick of `140f5390` onto tip **#1909** applied cleanly (no conflicts).
- Migration `20261201070000` →
  `20261211560000_supplier_order_provider_message_padded_identity_key_evidence.sql`
  past tip supplier email delivery provider_message_id padded `20261211550000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT/UPDATE unpadded or null
  `supplier_orders.provider_message_id` values only (supplier send integrity,
  operational backend foundation, tenant isolation, provider kill switch). Tip
  supplier email delivery provider_message_id padded probes pad
  `private.supplier_email_deliveries.provider_message_id`, not
  `public.supplier_orders.provider_message_id`.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with provider_message_id ASCII-C cntrl locale pin #445.

## Alone-OK

Orthogonal to tip stack through #1909 (supplier email delivery
provider_message_id padded / supplier email delivery RFC message id padded /
Square merchant_id padded / outreach message provider_message_id padded /
outreach message idempotency_key padded / outreach event provider_event_id
padded / outreach event provider_message_id padded / Gmail provider_subject
padded / POS integration sync_cursor padded / mise action rollback_reference
padded / activity trigger_reference padded / restaurant memory rule_reference
padded / activity related_entity_id padded / activity sequence_id padded /
activity related_entity_type padded / Gmail OAuth failure_code padded / Square
OAuth failure_code padded / and earlier padded identity stack). Sibling POS
sale source_record_id / POS sale provider_* / POS catalog mapping padded
identity tips remain orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **11**; `plan(11)` matches.
- Dedicated: `tests/supplierOrderProviderMessagePaddedIdentityKeyEvidence.test.ts` **4/4**.
- Related: `tests/supplierOrder*.test.ts` **12/12**.
- `npm test`: **1721** total / **1714** pass / **0** fail / **7** cancelled
  (tip #1909 recorded 1717/1710/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=11 remains for hosted proof.

## Suggested merge order

… → **#1909** → this PR (close #1492/#1399 when it merges; do not also merge
#1492; this already includes #1909…#1690).
