# Supplier confirmation padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/supplier-confirmation-padded-identity-key-evidence-main`

## Gap

`public.supplier_order_confirmations.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted
`private.service_record_supplier_confirmation` already trims
`p_idempotency_key` before insert, but every other insert path (service_role
direct inserts, future writers) can still stamp leading/trailing whitespace
onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed hosted row. Replay then conflicts with the hosted store.

## Change

- Domain: `invalid_idempotency_key_shape` via
  `validateSupplierOrderConfirmationIdempotencyKeyEvidence`
- Domain assert helper rejects padded keys with the same exception shape as the
  DB tip; blank/whitespace-only still raise a missing-key error
- Additive BEFORE INSERT trigger
  `private.enforce_supplier_confirmation_padded_identity_key_evidence` requiring
  `idempotency_key = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept + stored value + confirmation_reference, padded twin
  rejected by shape, only one trimmed identity remains)

## Alone-OK

Orthogonal to action-outcome padded identity #1388, mise-action padded identity
#1387, inventory padded identity #1382, restaurant-task padded identity #1383,
supplier-delivery padded identity #1384, finding-decision padded identity
#1385, activity-event padded identity #1386, and soft-null actor/time tips
#1263–#1381. Does not rewrite `service_record_supplier_confirmation`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
additive with #459 (COLLATE C pin on the same column) — this tip adds an
unpadded CHECK + BEFORE INSERT guard and does not replace the length CHECK.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`supplierConfirmationPaddedIdentityKeyEvidence`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
