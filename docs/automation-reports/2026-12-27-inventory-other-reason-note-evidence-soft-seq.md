# Soft-seq ready cut: inventory other-reason note evidence

Date: 2026-12-27 14:00Z  
Alone-OK / main tip superseded: **#1543** (ready re-cut of draft **#1275**)  
Soft-seq ready PR branch: `cursor/mise-other-reason-note-evidence-soft-seq-ready`  
Stacked on tip **#1860** @ `db9761a5` (`cursor/mise-padded-identity-key-evidence-soft-seq-ready`)  
Feature commit: `ac66d52a` (cherry-pick of `07aea609` with tip recon)

## Gap

Waste and stockout rows may use catch-all `reason_code = other`. Named reasons
are comparable on their own; `other` is not. Without a free-text
`metadata.note`, a manager JWT can rewrite on-hand under waste/stockout
semantics with no comparable explanation of what "other" meant.

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` /
  `inventoryEventTransport.ts` (retained tip transfer-location + quantity_moved
  + receipt/correction/transfer/waste/stockout/usage/adjustment allowlists +
  forged-mise / approve_count_session / mismatched-operator / slug / bounds /
  supplier-delivery / correction-reason / correction-note / blank
  source_reference / padded identity-key guards; other-reason note after tip
  waste allowlist + reason-slug + correction-note so tip
  `waste_requires_reason` / `invalid_waste_reason` /
  `invalid_reason_code_shape` / `correction_requires_note` still win; transport
  matchers after tip identity-key shape and ahead of tip length / waste-reason /
  generic evidence).
- Migration `20261126030000` → `20261211070000_inventory_other_reason_note_evidence.sql`
  past tip padded identity `20261211060000`.
- Soft-seq recon: tip waste allowlist accept loop in
  `tests/inventoryWasteEvidence.test.ts` stamps `metadata.note` when
  `reasonCode === "other"`; named reasons stay note-optional. Tip waste-reason
  pgTAP accept fixture uses `spoilage` (no stamp required).

## Alone-OK

Orthogonal to padded identity #1509/#1860, blank source_reference #1517/#1859,
correction-reason #1542/#1858, correction-note #1548/#1857, waste/stockout
source allowlists, and evidence bounds/slug tips already on the stack. Contested
later with full stockout reason allowlist #1541 (and UI #366) / waste reason
accept loops that mint `other` without a note — those must stamp a note when
they land after this tip. Leave alone receive #670/#1108–#1109 and approval
pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated other-reason note suite — 8/8 passed
- related inventory evidence suites — 120/120 passed
- `npm test` — 1475 total / 1468 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **52**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1860** → this soft-seq PR (close #1543/#1275 when this lands; do not also
merge #1543; this already includes #1860…#1690).
