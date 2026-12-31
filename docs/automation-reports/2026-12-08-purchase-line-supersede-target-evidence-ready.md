# Ready cut: purchase-line supersede target evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-line-supersede-target-evidence-ready`  
Ready re-cut of draft **#1290**

## Gap

`purchase_lines.supersedes_line_id` soft CHECKs only require same-restaurant
FK, non-self, and `revision > 0`. Hosted `supersede_purchase_line` inherits
supplier, document, line index, line type, and contiguous revision, but
direct inserts can forge a successor onto the wrong identity inside the same
restaurant. Netting then hides the real purchase history.

## Change

- Domain helper `validatePurchaseLineSupersedeTargetEvidence`
- Additive migration `20261208040000_purchase_line_supersede_target_evidence.sql`
  (forward-dated past `20261208030000` credit-memo line-type tip)
- BEFORE INSERT tip reconstructing `coalesce(supplier_id, nil UUID)`
- No table CHECK (cross-row identity; same shape as credit-link target tip)
- pgTAP plan=12 from assertion call sites

## Alone-OK

Orthogonal to purchase-line UI stack #1560–#1569, padded-identity ready-cuts
#1518–#1521, inventory ledger provenance #1618–#1619, canonical receipt #1620,
consistency_flags #1621/#1287, credit-link target #1622/#1288, and credit-memo
line-type #1623/#1289. Soft-sequential preferred if another `purchase_lines`
BEFORE INSERT tip merges first. Avoids contested receive #670/#1108/#1109.

## Verification

- `npm run typecheck` — passed
- focused suite — 7/7 passed (pgTAP plan=12 from assertion call sites)
- `npm test` — 683 pass / 0 fail / 7 cancelled (inherited)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment

## Close when merged

Close draft **#1290**.

Deploy the additive migration before hosted use.
