# Soft-seq ready cut: POS integration external_location_id padded identity key evidence

Date: 2026-12-28 17:00Z  
Alone-OK / main tip superseded: **#1516** (ready re-cut of **#1409**)  
Soft-seq ready PR branch: `cursor/mise-pos-integration-external-location-id-padded-soft-seq-ready`  
Stacked on tip **#1888** @ `44b2574e` (`cursor/mise-action-trigger-reference-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `f776bba5` + migration rename past tip

## Gap

`public.pos_integrations.external_location_id` is nullable text with no shape
CHECK on current main. Leading / trailing whitespace and whitespace-only values
are accepted. Hosted Square OAuth complete stamps
`nullif(trim(coalesce(p_external_location_id, '')), '')` so the happy path
stores a trimmed primary location snapshot (or null when disconnected / blank).
Trusted direct service_role inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable primary POS location identity that no
longer exact-equals the provider location id / sibling
`pos_locations.external_location_id` used for catalog mapping and sale
resolution.

This tip fails closed when a non-null `external_location_id` retains
leading/trailing whitespace. Null remains a valid disconnected / unset primary
location snapshot. Length / ASCII-class locale pins stay with open tip #466.
OAuth complete and sync RPCs are not rewritten. Sibling
`pos_locations.external_location_id` padding stays with tip #1870.

## Soft-seq recon

- Cherry-pick of `f776bba5` onto tip **#1888** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261201170000` →
  `20261211350000_pos_integration_external_location_id_padded_identity_key_evidence.sql`
  past tip mise-action trigger_reference padded `20261211340000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has `pos_locations.external_location_id` padded (#1870 /
  `20261211160000`); this tip targets `pos_integrations.external_location_id`
  (different table / column / constraint / trigger names). Soft additive with
  that tip and with open sync_cursor padded #1408/#1479 and locale pin #466.
  Probes insert/update only `external_location_id` shape on
  `pos_integrations` and do not touch tip-owned POS location rows. No probe
  retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1888 (mise-action trigger_reference padded /
activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action idempotency padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence). Soft
additive with external_location_id locale pin #466 and open sync_cursor padded
#1408/#1479. Soft additive with tip POS location padded #1870 (sibling
`pos_locations` table). Leave alone stockout reason #1541 (needs UI #366),
receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1516/#1409 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `posIntegrationExternalLocationIdPaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites — 187/187 passed
  (including dedicated)
- `npm test` — 1636 total / 1636 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1888** → this soft-seq PR (close #1516/#1409 when this lands; do not also
merge #1516; this already includes #1888…#1690).
