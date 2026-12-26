# Soft-seq ready cut: menu_items recipe confirmation actor evidence

Date: 2026-12-25  
Stacked on tip **#1813** @ `d7644487`  
Branch: `cursor/mise-recipe-confirmed-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1653** (draft **#1307**)

## Gap

`public.menu_items.recipe_confirmed_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity while
preserving confirmation history (`ON DELETE SET NULL`). Soft CHECK
`menu_items_recipe_authority_check` already pairs `recipe_confirmed_revision`
with `recipe_confirmed_at`, but still allows those fields with
`recipe_confirmed_by` null. Hosted `confirm_recipe_complete` stamps
`auth.uid()` via UPDATE, but direct / service_role inserts can still mint
unattributable confirmed recipe claims.

## Change

- Domain helper `validateRecipeConfirmedByEvidence`
  (`missing_recipe_confirmed_by`)
- Additive migration renamed
  `20261209090000` → `20261210590000_recipe_confirmed_by_evidence.sql`
  past tip agent-run completed_at evidence `20261210580000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  confirmation-implies-actor CHECK
- Does not rewrite `confirm_recipe_complete`
- Unconfirmed inserts and confirmation UPDATEs remain allowed
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `864ac632` onto tip **#1813** was clean.

- tip sibling fixtures INSERT unconfirmed menu items, then UPDATE with
  `recipe_confirmed_by` set — no soft-seq fixture stamps required
- leave unconfirmed inserts alone

## Verification

- focused suite (assertion call sites from source)
- `npm test`
- `npm run typecheck` / `design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

**Supersedes #1653 / #1307** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
