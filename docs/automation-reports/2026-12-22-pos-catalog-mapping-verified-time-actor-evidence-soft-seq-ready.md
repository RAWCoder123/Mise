# Soft-seq ready: POS catalog mapping verified time⇒actor evidence

Date: 2026-12-22 02:00Z  
Baseline tip: **#1801** `cursor/mise-pos-catalog-mapping-verified-actor-time-evidence-soft-seq-ready` @ `dc7aecb4`  
Branch: `cursor/mise-pos-catalog-mapping-verified-time-actor-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1375** (`cursor/mise-pos-catalog-mapping-verified-time-actor-evidence-main`)

## Gap

Soft status tips (`#1361` / `#1362` → tip `#1799` / `#1800`) already require
`verified_by` / `verified_at` when `verification_status = 'verified'`. They do
not require `verified_by` whenever `verified_at` is already stamped. Hosted
`public.review_pos_catalog_mapping` stamps actor and time together via UPDATE,
and sync writers INSERT draft rows with both fields null, but any INSERT that
reaches the table can still mint `verified_at` with a null `verified_by` —
including on `draft` / `rejected` / `expired` rows where the status tips never
demand a verification actor. That leaves a verification timestamp that Activity
/ audit analysis cannot place onto an attributable actor.

## Soft-seq recon

Cherry-picked `20bd24f7` onto tip `#1801` with clean auto-merge. Migration
renamed forward from `20261130070000` →
`20261210470000_pos_catalog_mapping_verified_time_actor_evidence.sql`
so it sorts after tip
`20261210460000_pos_catalog_mapping_verified_actor_time_evidence.sql`.

Soft contested fixtures:

- Tip `#1799` / `#1800` / `#1801` already stamp both `verified_at` and
  `verified_by` on verified POS catalog mapping inserts in
  `authoritative_pos_recipe_identity.test.sql` and
  `purchase_approval_authority.test.sql` — cherry-pick brought no further
  fixture diff.
- Tip `pos_mapping_review_workflow` INSERTs draft only, then UPDATEs via
  review — no coexistence stamp required.
- Tip `#1799` status⇒actor fail fixture (`verified` + `verified_at` + null
  `verified_by`) raises the same exception text this tip uses
  (`POS catalog mapping verifier is required`), so exact-message assertions
  remain honest; unique soft-null coverage is the draft / rejected
  time-without-actor inserts in this tip’s own pgTAP.
- Companion dual tip `#1801` / alone-OK `#1374` previously left
  time-without-actor INSERT as a leave-alone. With this tip on the stack that
  leave-alone is no longer true, so tip `#1801` pgTAP now expects
  `POS catalog mapping verifier is required` for that soft-null
  (tip-coexistence update). Symmetrically, this tip’s alone-OK leave-alone for
  actor-without-time now expects tip `#1801`’s
  `POS catalog mapping verification time is required`. Both-null inserts and
  anonymization UPDATEs remain allowed.

## Changes

- Domain helper `validatePosCatalogMappingVerifiedTimeActorEvidence`
  (`missing_verified_by`)
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor
  CHECK — leaves null-time inserts, verification UPDATEs, and
  account-deletion anonymization alone)
- Exception message reuses `#1361` / tip `#1799`:
  `POS catalog mapping verifier is required`
- pgTAP plan=10 from assertion call sites (both this tip and companion tip
  `#1801` remain plan=10 after coexistence updates)
- TS static test migration path updated to the renamed soft-seq timestamp
- Dual tip-coexistence soft-null assertions updated in both companion pgTAP
  files and mirrored in the focused TS coverage matches

## Verification

- `npm run typecheck` — passed
- Focused: time⇒actor + companion actor⇒time suites — **8/8**
- Assertion call sites from source (TS `assert.*`): **38** (time⇒actor) /
  **37** (actor⇒time companion after coexistence matches)
- pgTAP plan from source: **10** / **10**
- `npm test` — 1192 total / 1185 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=10)

## Supersedes

- Alone-OK / main tip **#1375**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1801** → **this PR**.

## Out of scope

- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Square/Gmail OAuth `failure_code` tips (#1654 / #1655)
