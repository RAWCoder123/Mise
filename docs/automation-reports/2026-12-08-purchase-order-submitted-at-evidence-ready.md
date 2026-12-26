# Ready cut: purchase order submitted_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-order-submitted-at-evidence-ready`  
Ready re-cut of draft **#1315**

## Gap

`purchase_orders.submitted_at` stays nullable so draft and cancelled rows
legitimately leave it null until a later submit / receive UPDATE stamps the
timestamp. Direct / `service_role` inserts can still mint
`status = 'submitted'` or `status = 'received'` with `submitted_at` null —
terminal purchase orders Activity / audit analysis cannot place in time.

## Change

- Domain helper `validatePurchaseOrderSubmittedAtEvidence`
  (`missing_submitted_at`)
- Additive migration
  `20261208170000_purchase_order_submitted_at_evidence.sql`
  (forward-dated past `20261208160000` ingredient-substitution verified_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (stays INSERT-only; preserves draft/cancelled
  inserts and submit UPDATEs)
- Does not rewrite any purchase writer
- Does not require a timestamp when status is still draft/cancelled
- pgTAP plan=9 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1315** onto `origin/main` @ `78da7376`. Orthogonal to
purchase-orders locale / supplier-name pins, inventory count-session approved
submit tips (#1320/#1321 stay draft until attributed approved fixtures stamp
submit evidence), ingredient / recipe / supplier-item verified tips
(#1631–#1636), and setup_attachments / autonomy-rule actor tips (#1316/#1317).
Soft-sequential preferred if another `purchase_orders` BEFORE INSERT tip
merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1315**.

Deploy the additive migration before hosted use.
