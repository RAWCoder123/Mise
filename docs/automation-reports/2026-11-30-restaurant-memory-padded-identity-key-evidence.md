# Restaurant memory padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/restaurant-memory-padded-identity-key-evidence-main`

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

## Change

- Domain: `invalid_dedupe_key_shape` via
  `validateRestaurantMemoryDedupeKeyEvidence`
- Domain assert helper rejects padded keys (blank still missing-key)
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring `dedupe_key = btrim(...)`
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept including mid-string spaces + stored value +
  memory_type, padded twin rejected by shape, only one trimmed identity remains)

## Alone-OK

Orthogonal to supplier-confirmation padded identity #1389, action-outcome
padded identity #1388, mise-action #1387, inventory #1382, restaurant-task
#1383, supplier-delivery #1384, finding-decision #1385, activity-event #1386,
and soft-null actor/time tips #1263–#1381. Does not rewrite hosted memory
writers or `record_supplier_delivery`.

Soft contested merge: none expected with length-only bounds. Soft additive with
#570 (cntrl COLLATE C pin on the same column) — this tip adds an unpadded CHECK
+ BEFORE INSERT guard and does not replace the length CHECK. Distinct from
operational_issues.dedupe_key ASCII charset pin #456 (different table;
memory keys intentionally keep mid-string spaces).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`restaurantMemoryPaddedIdentityKeyEvidence`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
