# Soft-seq ready cut: supplier email delivery provider_message_id padded identity

Date: 2026-12-29 13:00Z  
Alone-OK / main tip superseded: **#1491** (ready re-cut of **#1400**)  
Soft-seq ready PR branch: `cursor/mise-supplier-email-delivery-provider-message-padded-soft-seq-ready`  
Stacked on tip **#1908** @ `5fd09c59` (`cursor/mise-supplier-email-delivery-rfc-message-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `747875e8` → `a67a48e4` + migration rename `97013605`

## Gap

`private.supplier_email_deliveries.provider_message_id` is nullable and bounded
only by `length(...) between 1 and 512` on current main (no trim-equality). That
CHECK accepts whitespace-only values and does not require trim-equality. The
partial unique index on `provider_message_id` where `provider_message_id is not
null` therefore accepts a padded twin beside an unpadded row.

Hosted Gmail finalize (`private.service_complete_supplier_email_send`) validates
length and control characters but does not btrim before UPDATE. The Edge send
path passes provider message ids through without trim. Trusted direct
service_role inserts/updates, fixtures, and future writers can still stamp
leading/trailing spaces and invent a parallel provider-message identity.
Idempotent already-sent replay and exact `provider_message_id` duplicate
protection can then miss the forged twin or collide on conflict.

This tip fails closed at the database boundary for every insert and update path
when a non-null `provider_message_id` retains leading/trailing whitespace. Null
remains a valid sending/failed/unknown state (`sent_check` still requires a
non-null id only when `status = 'sent'`). Length and cntrl bounds stay with the
existing CHECK / ASCII-C pin (#444). Claim / finalize RPCs and Edge send are not
rewritten.

## Soft-seq recon

- Cherry-pick of `747875e8` onto tip **#1908** applied cleanly (no conflicts).
- Migration `20261201080000` →
  `20261211550000_supplier_email_delivery_provider_message_padded_identity_key_evidence.sql`
  past tip supplier email RFC message id padded `20261211540000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT/UPDATE unpadded or null
  `supplier_email_deliveries.provider_message_id` values only (failure-evidence,
  last_error_code padded, RFC message padded, durable supplier identity,
  supplier send integrity / ABA). Tip last_error_code padded probes pad
  `last_error_code`, not `provider_message_id`. Tip RFC message padded probes
  pad `rfc_message_id`, not `provider_message_id`.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with provider_message_id ASCII-C cntrl locale pin #444.

## Alone-OK

Orthogonal to tip stack through #1908 (supplier email delivery RFC message id
padded / Square merchant_id padded / outreach message provider_message_id
padded / outreach message idempotency_key padded / outreach event
provider_event_id padded / outreach event provider_message_id padded / Gmail
provider_subject padded / POS integration sync_cursor padded / mise action
rollback_reference padded / activity trigger_reference padded / restaurant
memory rule_reference padded / activity related_entity_id padded / activity
sequence_id padded / activity related_entity_type padded / Gmail OAuth
failure_code padded / Square OAuth failure_code padded / and earlier padded
identity stack). Sibling supplier order provider_message_id / POS sale
source_record_id / POS catalog mapping padded identity tips remain orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **11**; `plan(11)` matches.
- Dedicated: `tests/supplierEmailDeliveryProviderMessagePaddedIdentityKeyEvidence.test.ts` **4/4**.
- Related: `tests/supplierEmail*.test.ts` **16/16**.
- `npm test`: **1717** total / **1710** pass / **0** fail / **7** cancelled
  (tip #1908 recorded 1713/1713/0/0; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=11 remains for hosted proof.

## Suggested merge order

… → **#1908** → this PR (close #1491/#1400 when it merges; do not also merge
#1491; this already includes #1908…#1690).

## Supersedes

- **#1491** / draft **#1400**
