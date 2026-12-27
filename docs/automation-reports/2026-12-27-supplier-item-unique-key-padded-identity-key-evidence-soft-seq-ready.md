# Soft-seq ready cut: supplier item unique-key padded identity key evidence

Date: 2026-12-27 19:00Z  
Alone-OK / main tip superseded: **#1469** (ready re-cut of draft **#1428**)  
Soft-seq ready PR branch: `cursor/mise-unique-key-padded-soft-seq-ready`  
Stacked on tip **#1866** @ `8d64fd05` (`cursor/mise-supplier-sku-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `1c875f18` with tip recon → `a6b5038e` + rename `521ae04d`

## Gap

`public.supplier_items.supplier_name`, `item_name`, and `unit` participate in
`unique (restaurant_id, supplier_name, item_name, unit)`.
`supplier_items_operational_values_check` only requires
`length(trim(...)) > 0`, so leading/trailing whitespace around non-empty
content is accepted. Padded twins exact-differ from their trimmed logical
catalog identity and bypass uniqueness while remaining operationally
non-empty.

## Soft-seq recon

- Cherry-pick of `1c875f18` applied cleanly onto tip **#1866** (no conflicts;
  tip supplier_sku padded / mise-action trigger_type / supplier-confirmation /
  inventory ledger files untouched).
- Migration `20261202110000` →
  `20261211130000_supplier_item_unique_key_padded_identity_key_evidence.sql`
  past tip supplier_sku padded `20261211120000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: tip supplier_sku suite already inserts
  trimmed unique-key columns; null `supplier_sku` remains valid under tip
  #1866.

## Alone-OK

Orthogonal to tip stack through #1866 (supplier_sku padded / mise action
trigger_type padded / supplier confirmation padded / inventory actor_user_id /
transfer-reason / other-reason note / padded inventory identity / blank
source_reference / source allowlists). Soft additive with pack_size cntrl
locale pin #605 and tip #1866 itself. Leave alone stockout reason #1541
(needs UI #366), receive #670/#1108–#1109, and approval pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierItemUniqueKeyPaddedIdentityKeyEvidence` suite — 4/4 passed
- related padded / identity-key suites — 24/24 passed
- `npm test` — 1506 total / 1506 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **44**
- pgTAP plan=14 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1866** → this soft-seq PR (close #1469/#1428 when this lands; do not also
merge #1469; this already includes #1866…#1690).
