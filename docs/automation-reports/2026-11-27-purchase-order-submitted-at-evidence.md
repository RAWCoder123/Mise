# Purchase order submitted_at evidence INSERT tip

Date: 2026-11-27 (ready re-cut 2026-12-08)  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-order-submitted-at-evidence-ready`  
Ready re-cut of draft **#1315**

## Gap

`public.purchase_orders.submitted_at` is nullable so draft and cancelled rows
legitimately leave it null. Direct / `service_role` inserts can still mint
`status = 'submitted'` or `status = 'received'` with `submitted_at` null —
terminal purchase orders Activity / audit analysis cannot place in time.
Client DML is revoked; service_role / direct INSERT paths still reach the
table. Fixtures and demo paths INSERT draft-only (or stamp `submitted_at`
when submitting).

## Change

- Domain: `validatePurchaseOrderSubmittedAtEvidence` → `missing_submitted_at`
- Additive BEFORE INSERT tip only
  (`private.enforce_purchase_order_submitted_at_evidence`). Migration
  timestamp: `20261208170000`.
- Intentionally **no** NOT NULL / status-implies-timestamp CHECK — tip stays
  INSERT-only.
- Preserves draft / cancelled inserts and submit UPDATEs
- Does not rewrite any purchase writer
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to purchase-orders locale / supplier-name pins, inventory
count-session `submitted_at` CHECKs (#1320/#1321 stay draft), ingredient /
recipe / supplier-item verified tips (#1631–#1636), and tip stacks
#1263–#1314. Soft-sequential preferred if another `purchase_orders` BEFORE
INSERT tip merges first.

## Verification

- `npm run typecheck`
- focused `tests/purchaseOrderSubmittedAtEvidence.test.ts`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
- `npm run supabase:test` — not run in this environment when Docker is unavailable
