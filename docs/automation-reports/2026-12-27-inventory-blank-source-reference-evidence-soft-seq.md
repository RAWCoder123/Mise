# Soft-seq ready cut: inventory blank source_reference evidence

Date: 2026-12-27 12:00Z  
Alone-OK / main tip superseded: **#1517** (ready re-cut of draft **#1282**)  
Soft-seq ready PR branch: `cursor/mise-blank-source-reference-evidence-soft-seq-ready`  
Stacked on tip **#1858** @ `a696fa6a` (`cursor/mise-correction-reason-evidence-soft-seq-ready`)  
Feature commit: `4b658682` (cherry-pick of `a1120f9e` with tip recon)

## Gap

`public.inventory_events.source_reference` is optional. Hosted
`record_inventory_event` already nullif-trims blank values before insert, but
direct inserts, count-session approval, and demo/outbox accept can still stamp
whitespace-only or padded `source_reference` text onto the append-only ledger.

Blank padding invents a parallel identity beside null / the trimmed label, so
outbox replay can conflict with the hosted nullif-trim store and Activity /
write-path provenance cannot treat padding as a real reference.

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` / `inventoryEventTransport.ts`
  (retained tip transfer-location + quantity_moved + receipt/correction/transfer/
  waste/stockout/usage/adjustment allowlists + forged-mise / approve_count_session /
  mismatched-operator / slug / bounds / supplier-delivery / correction-reason /
  correction-note guards; blank source_reference after tip oversized length and
  before tip transfer/waste/supplier guards; transport matcher after tip oversized
  source_reference length and before tip slug / correction matchers).
- Migration `20261126100000` → `20261211050000_inventory_blank_source_reference_evidence.sql`
  past tip correction-reason stamp `20261211040000`.
- Soft-seq recon: no tip fixture stamps required — product writers already trim
  soft-empty references via `requireInventoryOperation`; tip accept fixtures use
  null or trimmed references. Dedicated blank/padded fixtures remain dedicated.
- Tip oversized length>200 still settles `oversized_source_reference` ahead of
  this shape guard; blank/padded short references settle
  `invalid_source_reference_shape` ahead of `invalid_supplier_delivery_reference`.

## Alone-OK

Orthogonal to evidence bounds #1536/#1848, source slug #1538/#1849, padded
identity keys #1509/#1382, correction-reason #1542/#1858, correction-note
#1548/#1857, and supplier-delivery UUID tips. Leave alone other-reason-note
#1275/#1543 and padded inventory identity #1509/#1382 for their own soft-seq
cuts. #1541 only with UI #366.

## Verification

- `npm run typecheck` — passed
- dedicated blank source_reference suite — 6/6 passed
- related inventory evidence suites — 123/123 passed
- `npm test` — 1459 total / 1452 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **33**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1858** → this soft-seq PR (close #1517/#1282 when this lands; do not also
merge #1517; this already includes #1858…#1690).
