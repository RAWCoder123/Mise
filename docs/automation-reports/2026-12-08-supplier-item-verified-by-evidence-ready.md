# Ready cut: supplier item verified_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-item-verified-by-evidence-ready`  
Ready re-cut of draft **#1313**

## Gap

`supplier_items.verified_by` stays nullable so draft / rejected / expired
inserts legitimately leave it null until a later verification UPDATE stamps
the actor. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves operational history. Direct inserts can
still mint a verified claim with `verified_by` null — a verification that
Activity / audit analysis cannot pin to an operator.

## Change

- Domain helper `validateSupplierItemVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration
  `20261208130000_supplier_item_verified_by_evidence.sql`
  (forward-dated past `20261208120000` recipe-version verified_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (stays INSERT-only; account-deletion UPDATE
  escape preserved)
- Does not rewrite any verify writer
- Does not require an actor when status is still draft/rejected/expired
- pgTAP plan=9 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1313** onto `origin/main` @ `78da7376`. Companion to
verified_at tip #1314 (still draft until its ready cut). Orthogonal to
supplier-item time↔actor pairing tips #1528/#1529, recipe-version verified
tips #1631/#1632, and inventory / restaurant-memory / purchase-line actor tips.
Soft-sequential preferred if another `supplier_items` BEFORE INSERT tip merges
first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1313**.

Deploy the additive migration before hosted use.
