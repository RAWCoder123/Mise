# Supplier delivery padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-delivery-padded-identity-key-evidence-main`

## Gap

`public.supplier_deliveries.client_delivery_id` and `idempotency_key` are NOT
NULL with `length(trim(...))` CHECKs on current main. Hosted
`record_supplier_delivery` already trims `p_client_delivery_id` and derives
`idempotency_key` from the trimmed client id before insert, but every other
insert path (service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto those identity columns.

Padded non-empty values pass the length CHECKs, so the unique indexes on
`(restaurant_id, client_delivery_id)` and `(restaurant_id, idempotency_key)`
invent a parallel identity beside the trimmed RPC row. Replay then conflicts
with the hosted trim store.

## Change

- Domain: `invalid_client_delivery_id_shape` /
  `invalid_idempotency_key_shape` via `validateClientDeliveryIdEvidence` /
  `validateSupplierDeliveryIdempotencyKeyEvidence`
- `resolveSupplierDeliveryClientId` rejects padded explicit client delivery ids
  before the application receive path records a delivery
- Additive BEFORE INSERT trigger
  `private.enforce_supplier_delivery_padded_identity_key_evidence` requiring
  both identity keys equal `btrim(...)`
- NOT VALID CHECKs mirror the same rules without rewriting history
- pgTAP plan=10 from assertion call sites (padded client / idempotency /
  tab-padded direct rejects, RPC padded trim accept + stored values, trimmed
  direct accept + stored values)

## Alone-OK

Orthogonal to inventory padded identity #1382, restaurant-task padded identity
#1383, receive discrepancy product work (#670), and soft-null actor/time tips
#1263–#1381. Does not rewrite `record_supplier_delivery`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch with deliveries application path that previously trimmed explicit
`clientDeliveryId` (now fail-closed when padded).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`supplierDeliveryPaddedIdentityKeyEvidence`) plus inventory→order workflow
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment
