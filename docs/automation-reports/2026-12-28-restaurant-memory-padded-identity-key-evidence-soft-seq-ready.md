# Soft-seq ready cut: restaurant-memory padded identity key evidence

Date: 2026-12-28 03:00Z  
Alone-OK / main tip superseded: **#1501** (ready re-cut of draft **#1390**)  
Soft-seq ready PR branch: `cursor/mise-restaurant-memory-padded-soft-seq-ready`  
Stacked on tip **#1874** @ `3cbf29e9` (`cursor/mise-modifier-recipe-adjustment-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `606ed7c2` → `7fada8bc` + rename `4d8c69b8`

## Gap

`public.restaurant_memories.dedupe_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers already mint
unpadded keys (for example
`format('supplier-delivery-outcome:%s', lower(trim(supplier_name)))`), but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, dedupe_key)` invents a parallel identity beside the trimmed
hosted row. Replay then conflicts with the hosted store.

Mid-string spaces remain valid for supplier-name legacy keys; this tip only
rejects leading/trailing whitespace.

## Soft-seq recon

- Cherry-pick of `606ed7c2` onto tip **#1874** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261130210000` →
  `20261211210000_restaurant_memory_padded_identity_key_evidence.sql`
  past tip modifier-recipe-adjustment padded `20261211200000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `restaurant_memories` padded-identity CHECK or trigger on
  `dedupe_key`; no tip fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1874 (modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type /
supplier confirmation / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts). Soft
additive with #570 (cntrl COLLATE C pin on the same column). Orthogonal to
supplier-confirmation / action-outcome / mise-action / restaurant-task /
supplier-delivery / finding-decision / activity-event padded tips
#1383–#1389/#1502–#1508. Leave alone stockout reason #1541 (needs UI #366),
receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1501/#1390 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `restaurantMemoryPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded suites — 75/75 passed (including dedicated)
- `npm test` — 1557 total / 1557 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **26**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1874** → this soft-seq PR (close #1501/#1390 when this lands; do not also
merge #1501; this already includes #1874…#1690).
