# Recalculation padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recalculation-padded-identity-key-evidence-main`

## Gap

`public.recalculation_runs.cycle_key` and `idempotency_key` are NOT NULL with
`length(trim(...))` CHECKs on current main. Hosted
`public.record_recalculation_run` already trims both keys before insert, but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto those columns.

Padded non-empty values pass the length CHECKs, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed RPC row. Replay then conflicts with the hosted trim store, and a padded
`cycle_key` invents a parallel correlation identity for the same attempt family.

## Change

- Domain: `invalid_cycle_key_shape` /
  `invalid_idempotency_key_shape` via
  `validateRecalculationCycleKeyEvidence` /
  `validateRecalculationIdempotencyKeyEvidence`
- Domain assert helpers reject padded keys (blank still missing-key)
- Additive BEFORE INSERT tip + NOT VALID CHECKs requiring
  `cycle_key = btrim(...)` and `idempotency_key = btrim(...)`
- pgTAP plan=10 from assertion call sites (padded / tab-padded direct rejects,
  RPC padded keys still trim + store trimmed values, trimmed direct accept +
  stored values)

## Alone-OK

Orthogonal to operational-issue padded identity #1391, restaurant-memory #1390,
supplier-confirmation #1389, action-outcome #1388, mise-action #1387,
activity-event #1386, finding-decision #1385, supplier-delivery #1384,
restaurant-task #1383, inventory #1382, and soft-null actor/time tips
#1263–#1381. Does not rewrite `record_recalculation_run`.

Soft contested merge: none expected with length-only bounds. Soft additive with
#452 (ASCII COLLATE C pin on the same key columns) — this tip adds unpadded
CHECKs + a BEFORE INSERT guard and does not replace the length CHECKs or
charset pin.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`recalculationPaddedIdentityKeyEvidence`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=10
  committed from assertion call sites
