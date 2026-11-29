# Supplier order purchase_authority_evaluated_at evidence (2026-11-29)

## Gap

`public.supplier_orders.purchase_authority` is NOT NULL with default `{}`. Soft
constraints only validate the jsonb object shape / size; they do not require
`purchase_authority_evaluated_at` whenever authority content is already
stamped. Direct / SECURITY DEFINER inserts can still mint a non-empty
`purchase_authority` object with `purchase_authority_evaluated_at` null.
Hosted approve writers INSERT `{}` plus evaluation time, then UPDATE non-empty
authority together with the same time. Authenticated client DML is revoked;
MISE-003B also revoked service_role DML on supplier_orders.

## Change

- Domain: `validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence` →
  `missing_purchase_authority_evaluated_at`
- Additive BEFORE INSERT tip only (no empty-implies-time CHECK)
- Exception: `Supplier order purchase authority evaluation time is required`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1366, including purchase-recommendation
approval dual tips (#1365/#1366) and supplier_orders sent_at / sent_by tips
(#1318/#1319). Soft contested merge: none. Reverse tip (evaluation time ⇒
non-empty authority) is rejected — hosted approve INSERT intentionally opens
with `{}` plus evaluated_at.

## Verification

- `npm run typecheck`
- focused purchase_authority_evaluated_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`
