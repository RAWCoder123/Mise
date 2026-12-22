# Soft-seq ready: POS catalog mapping verified_at evidence

Date: 2026-12-22 00:02Z  
Baseline tip: **#1799** `cursor/mise-pos-catalog-mapping-verified-by-evidence-soft-seq-ready` @ `18e2e9a2`  
Branch: `cursor/mise-pos-catalog-mapping-verified-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1362** (`cursor/mise-pos-catalog-mapping-verified-at-evidence-main`)

## Gap

`public.pos_catalog_item_mappings.verified_at` is nullable so draft /
rejected / expired inserts legitimately leave it null until a later
verification UPDATE stamps the timestamp. Account-deletion anonymization
clears only `verified_by` via `ON DELETE SET NULL` and preserves
`verified_at`. Hosted sync writers INSERT draft rows and the review workflow
later UPDATEs into `verification_status = 'verified'` with a stamped time,
but any insert path that reaches the table can still mint a verified claim
with `verified_at = null` — a verification that Activity / audit analysis
cannot place in time.

## Soft-seq recon

Cherry-picked `971786ed` onto tip `#1799` with clean auto-merge (fixture
stamps already present from tip `#1799` coexistence for companion
`verified_by`). Migration renamed forward from `20261129190000` →
`20261210450000_pos_catalog_mapping_verified_at_evidence.sql`
so it sorts after tip
`20261210440000_pos_catalog_mapping_verified_by_evidence.sql`.

Soft contested fixtures:

- Tip `#1799` already stamps both `verified_at` and `verified_by` on verified
  POS catalog mapping inserts in
  `authoritative_pos_recipe_identity.test.sql` and
  `purchase_approval_authority.test.sql` — cherry-pick brought no further
  fixture diff.
- Tip `pos_mapping_review_workflow` INSERTs draft only, then UPDATEs via
  review — no coexistence stamp required.
- Soft contested merge with `#1374` / `#1375` actor↔time pairing tips remains
  deferred until those land; fixtures already stamp both actor and time.

## Changes

- Domain helper `validatePosCatalogMappingVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves draft/rejected/expired inserts,
  review UPDATEs, and account-deletion anonymization alone)
- Exception message: `POS catalog mapping verification time is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posCatalogMappingVerifiedAtEvidence.test.ts` — **5/5**
- Assertion call sites from source (TS `assert.*`): **34**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1184 total / 1177 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1362**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1799** → **this PR**.

## Out of scope

- Companion POS catalog verified actor↔time pairing (#1374 / #1375)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1799 / #1798 / #1690–#1695 (already on tip)
