# Supplier item unique-key padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/supplier-items-unique-key-padded-identity-key-evidence-main`

## Gap

`public.supplier_items.supplier_name`, `item_name`, and `unit` participate in
`unique (restaurant_id, supplier_name, item_name, unit)`.
`supplier_items_operational_values_check` only requires
`length(trim(...)) > 0`, so padded non-empty values are accepted. Padded twins
exact-differ from trimmed logical catalog identities and bypass uniqueness
while remaining operationally non-empty. Client DML is revoked; trusted
service_role / superuser paths and fixtures can still invent those twins.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateSupplierItemSupplierNameEvidence` /
  `validateSupplierItemItemNameEvidence` /
  `validateSupplierItemUnitEvidence` and matching asserts
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECKs requiring each
  unique-key column equals `btrim(...)`
- pgTAP plan=14 from assertion call sites
- Does not rewrite catalog writers
- Does not touch nullable `supplier_sku` (#1427) or `pack_size` (#605)

## Alone-OK

Orthogonal to #1382–#1427. Soft additive with pack_size cntrl locale pin #605
and supplier_sku padded tip #1427.

## Verification

- [x] `npm run typecheck`
- [x] focused `supplierItemUniqueKeyPaddedIdentityKeyEvidence` 4/4
- [x] `npm test` 687 / 680 pass / 0 fail / 7 cancelled (pre-existing recalculationCycles withTimeout hang; open #1183)
- [x] `npm run security:static` + `security:backend` + `design:static`
- [ ] `npm run supabase:test` when Docker/pgTAP available (plan=14 from assertion call sites)
