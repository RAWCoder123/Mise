# Restaurant task padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-restaurant-task-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1383

## Gap

`public.restaurant_tasks.client_task_id` is NOT NULL with a `length(trim(...))`
CHECK on current main. `source_reference` is nullable with the same
length-after-trim bound when present. Hosted `create_restaurant_task` already
trims `p_client_task_id` and nullif-trims `p_source_reference` before insert,
but every other insert path (service_role direct inserts, future writers) can
still stamp leading/trailing whitespace onto those identity columns.

Padded non-empty values pass the length CHECKs, so the unique index on
`(restaurant_id, client_task_id)` invents a parallel identity beside the
trimmed RPC row. Present `source_reference` padding invents a parallel
provenance label beside null / the trimmed reference.

## Change

- Domain: `invalid_client_task_id_shape` /
  `invalid_source_reference_shape` via `validateClientTaskIdEvidence` /
  `validateRestaurantTaskSourceReferenceEvidence`
- `normalizeCreateRestaurantTaskInput` rejects padded identity keys before
  required/optional text normalization
- Additive BEFORE INSERT trigger
  `private.enforce_restaurant_task_padded_identity_key_evidence` requiring
  `client_task_id = btrim(...)` and `source_reference` null or trimmed
  non-empty
- NOT VALID CHECKs mirror the same rules without rewriting history
- pgTAP plan=10 from assertion call sites (padded client / source /
  tab-padded direct rejects, RPC padded trim accept + stored values, trimmed
  direct accept + stored values)

## Alone-OK

Orthogonal to inventory padded identity #1382, supplier-delivery #1384/#1507,
activity-event #1386/#1506, finding-decision #1385/#1505, mise-action
#1387/#1504, inventory source_reference #1282, COLLATE/ASCII-C restaurant_tasks
pins (#455/#498–#505), cancel-task product work (#378), and soft-null
actor/time tips #1263–#1381. Does not rewrite `create_restaurant_task`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch with existing restaurantTasks normalize tests only on the create-input
fixture that previously padded `clientTaskId` (now fail-closed).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 16/16 passed
  (`restaurantTaskPaddedIdentityKeyEvidence` + `restaurantTasks`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=10 committed from
  assertion call sites
