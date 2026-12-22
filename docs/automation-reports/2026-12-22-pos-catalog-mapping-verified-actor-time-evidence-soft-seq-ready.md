# Soft-seq ready: POS catalog mapping verified actor⇒time evidence

Date: 2026-12-22 01:01Z  
Baseline tip: **#1800** `cursor/mise-pos-catalog-mapping-verified-at-evidence-soft-seq-ready` @ `d6f9eeb7`  
Branch: `cursor/mise-pos-catalog-mapping-verified-actor-time-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1374** (`cursor/mise-pos-catalog-mapping-verified-actor-time-evidence-main`)

## Gap

Soft status tips (`#1361` / `#1362` → tip `#1799` / `#1800`) already require
`verified_by` / `verified_at` when `verification_status = 'verified'`. They do
not require `verified_at` whenever `verified_by` is already stamped. Hosted
`public.review_pos_catalog_mapping` stamps actor and time together via UPDATE,
and sync writers INSERT draft rows with both fields null, but any INSERT that
reaches the table can still mint `verified_by` with a null `verified_at` —
including on `draft` / `rejected` / `expired` rows where the status tips never
demand a verification timestamp. That leaves an attributed verification stamp
that Activity / audit analysis cannot place onto a time.

## Soft-seq recon

Cherry-picked `487f7750` onto tip `#1800` with clean auto-merge. Migration
renamed forward from `20261130060000` →
`20261210460000_pos_catalog_mapping_verified_actor_time_evidence.sql`
so it sorts after tip
`20261210450000_pos_catalog_mapping_verified_at_evidence.sql`.

Soft contested fixtures:

- Tip `#1799` / `#1800` already stamp both `verified_at` and `verified_by` on
  verified POS catalog mapping inserts in
  `authoritative_pos_recipe_identity.test.sql` and
  `purchase_approval_authority.test.sql` — cherry-pick brought no further
  fixture diff.
- Tip `pos_mapping_review_workflow` INSERTs draft only, then UPDATEs via
  review — no coexistence stamp required.
- Tip `#1800` status⇒time fail fixture (`verified` + `verified_by` + null
  `verified_at`) raises the same exception text this tip uses
  (`POS catalog mapping verification time is required`), so exact-message
  assertions remain honest; unique soft-null coverage is the draft / rejected
  actor-without-time inserts in this tip’s own pgTAP.
- Soft contested companion dual `#1375` (time⇒actor) remains deferred until
  that tip is soft-seq’d next; tip `#1799` fail fixture already stamps
  `verified_at` with null `verified_by` for the matching verifier message.

## Changes

- Domain helper `validatePosCatalogMappingVerifiedActorTimeEvidence`
  (`missing_verified_at`)
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time
  CHECK — leaves null-actor inserts, verification UPDATEs, and
  account-deletion anonymization alone)
- Exception message reuses `#1362` / tip `#1800`:
  `POS catalog mapping verification time is required`
- pgTAP plan=10 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posCatalogMappingVerifiedActorTimeEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **35**
- pgTAP plan from source: **10** (assertion call sites: **10**)
- `npm test` — 1188 total / 1181 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=10)

## Supersedes

- Alone-OK / main tip **#1374**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1800** → **this PR**.

## Out of scope

- Companion POS catalog verified time⇒actor dual (**#1375**)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1800 / #1799 / #1690–#1695 (already on tip)
- Square/Gmail OAuth `failure_code` tips (#1654 / #1655) soft contested with
  claimed_at/failed_at tip stack
