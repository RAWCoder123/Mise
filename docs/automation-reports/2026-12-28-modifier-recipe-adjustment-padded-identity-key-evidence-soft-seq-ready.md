# Soft-seq ready cut: modifier-recipe-adjustment padded identity key evidence

Date: 2026-12-28 02:00Z  
Alone-OK / main tip superseded: **#1500** (ready re-cut of tip **#1396**)  
Soft-seq ready PR branch: `cursor/mise-modifier-recipe-adjustment-padded-soft-seq-ready`  
Stacked on tip **#1873** @ `324fb9d5` (`cursor/mise-operational-issue-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `6c21bbf2` → `173171c6` + rename `b6c9c63a`

## Gap

`public.modifier_recipe_adjustments.external_modifier_id` is NOT NULL and
participates in the unique index
`(restaurant_id, recipe_version_id, external_modifier_id, inventory_item_id)`.
Current main has no trim-equality CHECK. Authenticated clients hold SELECT
only; service_role holds ALL. There is no hosted application writer that
inserts modifier recipe adjustments yet, so every insert path is a trusted
direct service_role / fixture / future-writer path that can still stamp
leading or trailing whitespace onto that identity column.

Padded non-empty values invent a parallel unique identity beside an unpadded
row for the same recipe version and inventory item. POS sale modifier → recipe
adjustment resolution that assumes one provider modifier identity can then miss
the forged twin or collide on replay.

## Soft-seq recon

- Cherry-pick of `6c21bbf2` onto tip **#1873** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261201040000` →
  `20261211200000_modifier_recipe_adjustment_padded_identity_key_evidence.sql`
  past tip operational-issue padded `20261211190000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `modifier_recipe_adjustments` padded-identity CHECK or
  trigger on `external_modifier_id`; no tip fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1873 (operational-issue padded / recalculation
padded / purchase-decision padded / POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation / inventory actor_user_id /
transfer-reason / other-reason note / padded inventory identity / blank
source_reference / source allowlists / purchase-line consistency_flags /
recorded_by / supersede-target / credit-memo / credit-link / prediction facts).
Soft additive with ASCII-C `modifier_name` pin (#602 / draft #468). Orthogonal
to inventory through POS catalog mapping padded identity tips
#1382–#1395/#1495. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1500/#1396 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `modifierRecipeAdjustmentPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded suites — 61/61 passed (68/68 including dedicated)
- `npm test` — 1550 total / 1550 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **25**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1873** → this soft-seq PR (close #1500/#1396 when this lands; do not also
merge #1500; this already includes #1873…#1690).
