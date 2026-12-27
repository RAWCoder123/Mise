# Supplier confirmation reference padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded supplier confirmation reference identity keys

## Gap

`public.supplier_order_confirmations.confirmation_reference` is nullable text
with no shape CHECK on current main. Leading / trailing whitespace and
whitespace-only values are accepted. Hosted
`private.service_record_supplier_confirmation` already stores
`nullif(left(trim(p_confirmation_reference), 512), '')`, so the happy path
stores a trimmed vendor confirmation reference (or null). Trusted direct
inserts, fixtures, and future writers can still stamp padding and invent a
durable confirmation reference that no longer exact-equals sibling
confirmation / activity correlation used for audit replay and filtering.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateSupplierConfirmationReferenceEvidence` and matching assert helper
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `confirmation_reference = btrim(confirmation_reference)` when non-null
- pgTAP plan=11 from assertion call sites
- Does not rewrite `private.service_record_supplier_confirmation` /
  `public.service_record_supplier_confirmation`
- Does not require `confirmation_reference` (null remains valid)
- Does not cover `idempotency_key` (owned by #1389)

## Alone-OK

Orthogonal to #1382–#1424 (including supplier_order_confirmations
idempotency_key #1389). Soft additive with confirmation_reference cntrl
locale pin #604.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 — passed
  (`supplierConfirmationReferencePaddedIdentityKeyEvidence`)
- `npm test` → 687 / 680 pass / 0 fail / 7 cancelled
  (pre-existing `recalculationCycles` withTimeout hang)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
