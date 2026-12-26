# Ready cut: purchase-line recorded_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-line-recorded-by-evidence-ready`  
Ready re-cut of draft **#1292**

## Gap

`purchase_lines.recorded_by` is nullable so account deletion can anonymize only
the recorder while preserving append-only business fields. Hosted
`private.append_purchase_line` stamps `auth.uid()`, but direct inserts can mint
unattributable purchase or credit history. Activity / netting / audit analysis
then cannot pin the row to an operator.

## Change

- Domain helper `validatePurchaseLineRecordedByEvidence` (`missing_recorded_by`)
- Additive migration `20261208050000_purchase_line_recorded_by_evidence.sql`
  (forward-dated past `20261208040000` supersede-target tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL CHECK (would block
  account-deletion anonymization UPDATEs)
- pgTAP plan=8 from assertion call sites

## Alone-OK

Orthogonal to purchase-line UI stack #1560–#1569, padded-identity ready-cuts
#1518–#1521, inventory ledger provenance #1618–#1619, canonical receipt #1620,
consistency_flags #1621/#1287, credit-link target #1622/#1288, credit-memo
line-type #1623/#1289, and supersede-target #1624/#1290. Soft-sequential
preferred if another `purchase_lines` BEFORE INSERT tip merges first. Avoids
contested receive #670/#1108/#1109.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment

## Close when merged

Close draft **#1292**.

Deploy the additive migration before hosted use.
