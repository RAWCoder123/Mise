# Soft-seq ready cut: supplier email delivery RFC message id padded identity

Date: 2026-12-29 12:00Z  
Alone-OK / main tip superseded: **#1490** (ready re-cut of **#1401**)  
Soft-seq ready PR branch: `cursor/mise-supplier-email-delivery-rfc-message-padded-soft-seq-ready`  
Stacked on tip **#1907** @ `fd49030d` (`cursor/mise-square-merchant-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `c908fd32` → `2f592570` + migration rename `a8d349dd`

## Gap

`private.supplier_email_deliveries.rfc_message_id` is NOT NULL and bounded only by
`length(...) between 6 and 512` plus a cntrl CHECK on current main (no
trim-equality). That CHECK accepts leading/trailing whitespace and
whitespace-only values of length 6–512. Hosted claim
(`private.service_claim_supplier_email_send`) validates length and control
characters but does not btrim before INSERT/UPDATE. Reclaim compares
exact inequality (`delivery.rfc_message_id <> p_rfc_message_id`), so a padded
stored Message-Id and a trimmed reclaim Message-Id diverge. Trusted direct
service_role inserts/updates, fixtures, and future writers can stamp padding
and invent a parallel RFC Message-Id identity beside a clean claim.

This tip fails closed at the database boundary for every insert and update path
when `rfc_message_id` retains leading/trailing whitespace. Length and cntrl
bounds stay with the existing CHECK / ASCII-C pins (#418 / #427). Claim /
finalize RPCs and Edge send are not rewritten.

## Soft-seq recon

- Cherry-pick of `c908fd32` onto tip **#1907** applied cleanly (no conflicts).
- Migration `20261201090000` →
  `20261211540000_supplier_email_delivery_rfc_message_padded_identity_key_evidence.sql`
  past tip Square merchant_id padded `20261211530000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT/UPDATE unpadded
  `supplier_email_deliveries.rfc_message_id` values only (failure-evidence,
  last_error_code padded, durable supplier identity, supplier send integrity /
  ABA). Tip last_error_code padded probes pad `last_error_code`, not
  `rfc_message_id`. Sibling provider_message_id padded tip (#1491) is not yet
  on the tip stack.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with RFC Message-Id cntrl locale pins #418 / #427.

## Alone-OK

Orthogonal to tip stack through #1907 (Square merchant_id padded / outreach
message provider_message_id padded / outreach message idempotency_key padded /
outreach event provider_event_id padded / outreach event provider_message_id
padded / Gmail provider_subject padded / POS integration sync_cursor padded /
mise action rollback_reference padded / activity trigger_reference padded /
restaurant memory rule_reference padded / activity related_entity_id padded /
activity sequence_id padded / activity related_entity_type padded / Gmail OAuth
failure_code padded / Square OAuth failure_code padded / and earlier padded
identity stack). Sibling supplier-email provider_message_id / supplier order /
POS sale / POS catalog padded identity tips remain orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (TS `assert.*` dedicated suite mirrors
  pgTAP plan): **10** (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file; plan(10) matches).
- Dedicated: `tests/supplierEmailDeliveryRfcMessagePaddedIdentityKeyEvidence.test.ts` **4/4**.
- Related: `tests/supplierEmail*.test.ts` **12/12**.
- `npm test`: **1713** total / **1713** pass / **0** fail / **0** cancelled
  (tip #1907 recorded 1709/1702/0/7; +4 dedicated; previously cancelled
  recalculationCycles/withTimeout tests passed in this environment).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=10 remains for hosted proof.

## Suggested merge order

… → **#1907** → this PR (close #1490/#1401 when it merges; do not also merge
#1490; this already includes #1907…#1690).

## Supersedes

- **#1490** / draft **#1401**
