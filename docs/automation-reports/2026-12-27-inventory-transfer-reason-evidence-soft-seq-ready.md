# Soft-seq ready cut: inventory transfer reason evidence

Date: 2026-12-27 15:00Z  
Alone-OK / main tip superseded: **#1544** (ready re-cut of draft **#1276**)  
Soft-seq ready PR branch: `cursor/mise-transfer-reason-evidence-soft-seq-ready`  
Stacked on tip **#1861** @ `2d50f5d3` (`cursor/mise-other-reason-note-evidence-soft-seq-ready`)  
Feature commit: `facdf737` (cherry-pick of `9529ee2c` with tip recon)

## Gap

`record_inventory_event` accepted `transfer` rows with missing or free-form
`reason_code`. A manager JWT could rewrite stock under transfer semantics
without the product station-transfer taxonomy, leaving Activity / station
analysis without stable provenance.

Product writers already stamp:

- #1100 `transfer_inventory` → `reason_code = station_transfer`

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` /
  `inventoryEventTransport.ts` (retained tip transfer-location +
  quantity_moved + receipt/correction/transfer/waste/stockout/usage/adjustment
  allowlists + forged-mise / approve_count_session / mismatched-operator /
  slug / bounds / supplier-delivery / correction-reason / correction-note /
  blank source_reference / padded identity-key / other-reason note guards;
  transfer-reason after tip transfer-location + quantity_moved and before tip
  waste / reason-slug so tip location/quantity_moved settles stay distinct;
  transport matchers after tip quantity_moved and ahead of tip length /
  waste-reason / generic evidence).
- Migration `20261126040000` → `20261211080000_inventory_transfer_reason_evidence.sql`
  past tip other-reason note `20261211070000`.
- Soft-seq recon stamps tip transfer-location + quantity_moved on dedicated
  reason accept/reject fixtures (TS + pgTAP) so tip location/quantity_moved
  still win when intended; stamps tip `approve_count_session` / waste
  `spoilage` on dedicated non-transfer accepts; ledger zero-transfer accept
  keeps tip `station_transfer` (replaces legacy `transfer` label).

## Alone-OK

Orthogonal to transfer-source #1553/#1845, transfer-location #1556/#1842,
quantity_moved #1549/#1856, other-reason note #1543/#1861, waste/stockout/
correction reason tips, and purchase-line tips. Contested later only if a
sibling tip mints transfer accepts without `station_transfer` after this lands.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated transfer-reason suite — 8/8 passed
- related inventory evidence suites — 119/119 passed
- `npm test` — 1483 total / 1483 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **45**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1861** → this soft-seq PR (close #1544/#1276 when this lands; do not also
merge #1544; this already includes #1861…#1690).
