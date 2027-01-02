# Soft-seq ready cut: purchase-line normalized_item_key unpadded evidence

Date: 2026-12-27 20:00Z  
Alone-OK / main tip superseded: **#1519** (ready re-cut of draft **#1286**)  
Soft-seq ready PR branch: `cursor/mise-purchase-line-normalized-item-key-padded-soft-seq-ready`  
Stacked on tip **#1867** @ `cafd5102` (`cursor/mise-unique-key-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `e74fff77` with tip recon → `75aca207` + rename `33410e99`

## Gap

`public.purchase_lines.normalized_item_key` is part of the netting group
`(restaurant, supplier, normalized_item_key, unit_of_measure, currency)`.
Hosted `private.normalize_purchase_item_key` already btrims, but the column
CHECK is length-only (`between 1 and 500`). Direct inserts can stamp padded
keys and invent a parallel net group beside the trimmed key, so credits and
purchases that a human would call the same item fail to net.

## Soft-seq recon

- Cherry-pick of `e74fff77` onto tip **#1867** conflicted only on
  `services/domain/purchaseLines.ts` imports: kept tip
  `validatePurchaseLineConsistencyFlagsEvidence` and added
  `validatePurchaseLineNormalizedItemKeyEvidence`.
- Migration `20261126140000` →
  `20261211140000_purchase_line_normalized_item_key_unpadded_evidence.sql`
  past tip supplier item unique-key padded `20261211130000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: tip purchase-line evidence suites already
  insert trimmed `normalized_item_key` values and non-null `recorded_by`.

## Alone-OK

Orthogonal to tip stack through #1867 (supplier item unique-key / supplier_sku
/ mise action trigger_type / supplier confirmation / inventory actor_user_id /
transfer-reason / other-reason note / padded inventory identity / blank
source_reference / source allowlists / purchase-line consistency_flags /
recorded_by / supersede-target / credit-memo / credit-link). Soft sequential
with unit/pack unpadded #1520/#1284 on `purchaseLines.ts`. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `purchaseLineNormalizedItemKeyUnpaddedEvidence` suite — 4/4 passed
- related purchase-line / padded identity suites — 41/41 passed
- `npm test` — 1510 total / 1510 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **39**
- pgTAP plan=12 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1867** → this soft-seq PR (close #1519/#1286 when this lands; do not also
merge #1519; this already includes #1867…#1690).
