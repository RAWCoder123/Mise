# Ready cut: recipe confirmed-by evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recipe-confirmed-by-evidence-ready`  
Ready re-cut of draft **#1307**

## Gap

`menu_items.recipe_confirmed_by` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity while preserving
confirmation history (`ON DELETE SET NULL`). Soft CHECK
`menu_items_recipe_authority_check` already requires
`recipe_confirmed_revision` and `recipe_confirmed_at` together, but still
allows a confirmed row with `recipe_confirmed_by` null. Hosted
`confirm_recipe_complete` stamps `auth.uid()` via UPDATE, but direct INSERT
paths can still mint an unattributable confirmed recipe claim.

## Change

- Domain helper `validateRecipeConfirmedByEvidence`
  (`missing_recipe_confirmed_by`)
- Additive migration
  `20261209090000_recipe_confirmed_by_evidence.sql`
  (forward-dated past `20261209080000` supplier-email failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  confirmation-implies-actor CHECK
- Does not rewrite `confirm_recipe_complete`
- Unconfirmed inserts and confirmation UPDATEs remain allowed
- Account-deletion anonymization UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1307** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1652 / ready cuts of mise_actions /
restaurant-memory / activity / audit-log actor tips (#1298–#1306 /
#1620–#1652), locale / ASCII-C pins, and supplier-email failure tip
(#1323 / #1652). Existing fixtures INSERT unconfirmed menu items, then UPDATE
with `recipe_confirmed_by` set — no soft-seq fixture stamps required.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1307**.

Deploy the additive migration before hosted use.
