# Modifier recipe adjustment padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-modifier-recipe-adjustment-padded-identity-key-evidence-main`

## Gap

`public.modifier_recipe_adjustments.external_modifier_id` is NOT NULL and
participates in the unique index
`(restaurant_id, recipe_version_id, external_modifier_id, inventory_item_id)` on
current main, but no trim-equality CHECK exists. Authenticated clients hold
SELECT only; service_role holds ALL. There is no hosted application writer that
inserts modifier recipe adjustments yet, so every insert path is a trusted
direct service_role / fixture / future-writer path that can still stamp
leading/trailing whitespace and invent a parallel unique identity beside an
unpadded row for the same recipe version and inventory item. POS sale
modifier → recipe adjustment resolution that assumes one provider modifier
identity can then miss the forged twin or collide on replay.

## Change

- Domain: `invalid_external_modifier_id_shape` via
  `validateModifierRecipeExternalModifierIdEvidence` /
  `assertModifierRecipeExternalModifierId`
- Additive BEFORE INSERT trigger
  `private.enforce_modifier_recipe_adjustment_padded_identity_key_evidence`
  requiring `external_modifier_id = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded rejects, trimmed
  accept + stored values, padded twin rejected by shape)

## Alone-OK

Orthogonal to inventory through POS catalog mapping padded identity tips
#1382–#1395. Soft additive with ASCII-C `modifier_name` pin (#602). Does not
rewrite Square OAuth/catalog sync writers or invent a hosted modifier writer.
Soft contested merge: none expected with length-only or soft-null tips on
adjacent recipe tables.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
- `npm test` — 690 / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=8 committed from
  assertion call sites
