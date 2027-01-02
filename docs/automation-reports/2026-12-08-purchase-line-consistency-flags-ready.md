# Ready cut: purchase-line consistency_flags evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-line-consistency-flags-ready`  
Ready re-cut of draft **#1287**

## Gap

`purchase_lines.consistency_flags` are allowlist-bounded but not reconstructed
from recorded line evidence. Direct inserts can forge empty flags over a
price/unit contradiction (hiding under `confirmed`) or invent downgrade flags
on a clean line. Confidence ceilings and activity downgrade summaries trust
the stored array.

## Change

- Domain helper `validatePurchaseLineConsistencyFlagsEvidence`
- Product `normalizePurchaseLineInput` contract pin against stored-shape
  reconstruction
- Additive migration `20261208010000_purchase_line_consistency_flags_evidence.sql`
  (forward-dated past `20261208000000` supplier-delivery canonical receipt tip)
- BEFORE INSERT tip + NOT VALID CHECK
- pgTAP plan=12 from assertion call sites

## Alone-OK

Orthogonal to purchase-line UI stack #1560–#1569, padded-identity ready-cuts
#1518–#1521, inventory ledger provenance #1550–#1558 / #1618–#1619, and
canonical receipt #1620. Soft-sequential preferred if another purchase_lines
BEFORE INSERT tip merges first. Avoids contested receive #670/#1108/#1109.

## Close when merged

Close draft **#1287**.
