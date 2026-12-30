# Soft-seq ready cut: inventory correction reason evidence

Date: 2026-12-27 11:00Z  
Alone-OK / main tip superseded: **#1542** (ready re-cut of draft **#1274**)  
Soft-seq ready PR branch: `cursor/mise-correction-reason-evidence-soft-seq-ready`  
Stacked on tip **#1857** @ `66ed67e5` (`cursor/mise-correction-note-evidence-soft-seq-ready`)  
Feature commit: `4786994c` (cherry-pick of `71fc028d` with tip recon)

## Gap

`record_inventory_event` accepted `correction` rows with missing or free-form
`reason_code`. A manager JWT could rewrite on-hand under correction semantics
without a comparable taxonomy (`manual_fix`, case variants, blank), leaving
Activity / correction analysis without stable provenance.

Product writers already stamp bounded codes:

- #345 waste correction → `waste_correction`
- #350 receipt correction → `receipt_correction`

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` / `inventoryEventTransport.ts`
  (retained tip transfer-location + quantity_moved + receipt/correction/transfer/
  waste/stockout/usage/adjustment allowlists + forged-mise / approve_count_session /
  mismatched-operator / slug / bounds / supplier-delivery / correction-note guards;
  correction-reason after tip supplier-delivery and before tip correction-note;
  transport matchers after tip reason-slug and before tip correction-note).
- Migration `20261126020000` → `20261211040000_inventory_correction_reason_evidence.sql`
  past tip correction-note `20261211030000`.
- Soft-seq recon stamps tip correction-note on dedicated reason accept/reject
  fixtures (TS + pgTAP) so tip note still wins when intended; stamps allowlisted
  `waste_correction` on tip correction-source accept/reject fixtures (TS + pgTAP)
  so tip source allowlist still wins; ledger correction accepts keep tip
  `operator_correction` + `receipt_correction` + notes; dedicated non-correction
  accept path stamps tip `approve_count_session` / waste `spoilage`.
- Domain case-variant `Waste_Correction` settles as tip `invalid_reason_code_shape`
  ahead of this allowlist; hosted tip order still lets the allowlist win ahead of
  `zz_*` reason-slug for the same pgTAP case-variant fixture.

## Alone-OK

Orthogonal to correction-source #1272/#1555/#1843, correction-note #1273/#1548/#1857,
supersede #394/#1624, exact-reverse #395, waste/stockout reason tips, and
purchase-line tips. Leave alone other-reason-note #1275/#1543 and blank
source_reference #1282/#1517.

## Verification

- `npm run typecheck` — passed
- dedicated correction-reason suite — 8/8 passed
- related inventory evidence suites — 122/122 passed
- `npm test` — 1453 total / 1446 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **45**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1857** → this soft-seq PR (close #1542/#1274 when this lands; do not also
merge #1542; this already includes #1857…#1690).
