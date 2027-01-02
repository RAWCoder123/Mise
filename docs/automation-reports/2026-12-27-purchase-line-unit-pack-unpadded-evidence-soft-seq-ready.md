# Soft-seq ready cut: purchase-line unit/pack unpadded evidence

Date: 2026-12-27 21:00Z  
Alone-OK / main tip superseded: **#1520** (ready re-cut of draft **#1284**)  
Soft-seq ready PR branch: `cursor/mise-purchase-line-unit-pack-unpadded-soft-seq-ready`  
Stacked on tip **#1868** @ `3de8e1a9` (`cursor/mise-purchase-line-normalized-item-key-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `4583c645` with tip recon → `cff57a28` + rename `9efc5456`

## Gap

`public.purchase_lines.unit_of_measure` and `pack_size` are optional labels.
Hosted `private.purchase_line_text` already btrims them before append, but every
other insert path (direct service_role inserts, append helpers that skip the
ingest preflight, future writers) can still stamp padded labels onto the
append-only ledger.

`unit_of_measure` is part of the netting group
`(restaurant, supplier, normalized_item_key, unit_of_measure, currency)`.
Padding invents a parallel net group beside the trimmed label, so credits and
purchases that a human would call the same unit fail to net. Padded `pack_size`
similarly splits pack-unit dimension checks and provenance.

## Soft-seq recon

- Cherry-pick of `4583c645` onto tip **#1868** conflicted only on
  `services/domain/purchaseLines.ts` imports: kept tip
  `validatePurchaseLineConsistencyFlagsEvidence` and
  `validatePurchaseLineNormalizedItemKeyEvidence`, and added
  `validatePurchaseLineUnitOfMeasureEvidence` /
  `validatePurchaseLinePackSizeEvidence`.
- Body auto-merged: unit/pack fail-closed checks sit after tip normalized-key
  validation and before `optionalBoundedText` for unit/pack.
- Migration `20261126120000` →
  `20261211150000_purchase_line_unit_pack_unpadded_evidence.sql`
  past tip normalized_item_key unpadded `20261211140000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: tip purchase-line evidence suites already
  insert trimmed `unit_of_measure` / `pack_size` labels and non-null
  `recorded_by`.

## Alone-OK

Orthogonal to tip stack through #1868 (normalized_item_key unpadded / supplier
item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link). Soft sequential with tip #1868 on `purchaseLines.ts`. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `purchaseLineUnitPackUnpaddedEvidence` suite — 5/5 passed
- related purchase-line / padded identity suites — 44/44 passed
- `npm test` — 1515 total / 1515 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **46**
- pgTAP plan=12 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1868** → this soft-seq PR (close #1520/#1284 when this lands; do not also
merge #1520; this already includes #1868…#1690).
