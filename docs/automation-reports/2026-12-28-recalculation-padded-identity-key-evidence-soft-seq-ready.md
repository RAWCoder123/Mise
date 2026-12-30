# Soft-seq ready cut: recalculation-run padded identity key evidence

Date: 2026-12-28 00:00Z  
Alone-OK / main tip superseded: **#1498** (ready re-cut of draft **#1392**)  
Soft-seq ready PR branch: `cursor/mise-recalculation-padded-soft-seq-ready`  
Stacked on tip **#1871** @ `e9bad982` (`cursor/mise-purchase-decision-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `d9d64a2d` → `10539de9` + rename `03bafe9f`

## Gap

`public.recalculation_runs.cycle_key` and `idempotency_key` are NOT NULL with
`length(trim(...))` CHECKs on current main. Hosted
`public.record_recalculation_run` already trims both identity keys before
insert, but every other insert path (service_role direct inserts, future
writers) can still stamp leading/trailing whitespace onto those columns.

Padded non-empty values pass the length CHECKs, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed RPC row. Replay then conflicts with the hosted trim store, and a
padded `cycle_key` invents a parallel correlation identity for the same
attempt family.

## Soft-seq recon

- Cherry-pick of `d9d64a2d` onto tip **#1871** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261130230000` →
  `20261211180000_recalculation_padded_identity_key_evidence.sql`
  past tip purchase-decision padded `20261211170000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `recalculation_runs` padded-identity CHECK or trigger on
  `cycle_key` / `idempotency_key`; no tip fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1871 (purchase-decision padded / POS location
padded / purchase-line unit/pack / normalized_item_key / supplier item
unique-key / supplier_sku / mise action trigger_type / supplier confirmation /
inventory actor_user_id / transfer-reason / other-reason note / padded
inventory identity / blank source_reference / source allowlists / purchase-line
consistency_flags / recorded_by / supersede-target / credit-memo / credit-link /
prediction facts). Soft additive with #452 (ASCII COLLATE C pin on the same
key columns). Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1498/#1392 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `recalculationPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / recalculation ledger suites — 60/60 passed
- `npm test` — 1536 total / 1536 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **33**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1871** → this soft-seq PR (close #1498/#1392 when this lands; do not also
merge #1498; this already includes #1871…#1690).
