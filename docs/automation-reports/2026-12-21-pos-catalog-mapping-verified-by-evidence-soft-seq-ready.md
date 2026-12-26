# Soft-seq ready: POS catalog mapping verified_by evidence

Date: 2026-12-21 23:00Z  
Baseline tip: **#1798** `cursor/mise-square-oauth-failed-at-evidence-soft-seq-ready` @ `3afe53da`  
Branch: `cursor/mise-pos-catalog-mapping-verified-by-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1361** (`cursor/mise-pos-catalog-mapping-verified-by-evidence-main`)

## Gap

`public.pos_catalog_item_mappings.verified_by` is nullable so account deletion
can anonymize only the verifier while preserving the mapping's operational
history (`ON DELETE SET NULL`). Hosted sync writers INSERT draft rows and the
review workflow later UPDATEs into `verification_status = 'verified'` with a
stamped actor, but any insert path that reaches the table can still mint a
verified claim with `verified_by = null` — an unattributable verification that
Activity / audit analysis cannot pin to an operator.

## Soft-seq recon

Cherry-picked `c04f79e7` onto tip `#1798` with clean auto-merge.
Migration renamed forward from `20261129180000` →
`20261210440000_pos_catalog_mapping_verified_by_evidence.sql`
so it sorts after tip
`20261210430000_square_oauth_failed_at_evidence.sql`.

Soft contested fixtures:

- Tip `#1798` still inserts verified POS catalog mappings without
  `verified_by` / `verified_at` in
  `authoritative_pos_recipe_identity.test.sql` and
  `purchase_approval_authority.test.sql`. This tip stamps both fields so
  sibling suites stay green under the tip and remain compatible with companion
  `verified_at` tip `#1362` (different column / exception; shared fixture stamp
  already includes both).
- Tip `pos_mapping_review_workflow.test.sql` INSERTs draft only, then UPDATEs
  via review — no coexistence stamp required.
- Soft contested merge with `#1362` / `#1374` / `#1375` pairing tips remains
  deferred until those land; fixtures already stamp both actor and time.

## Changes

- Domain helper `validatePosCatalogMappingVerifiedByEvidence`
  (`missing_verified_by`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-actor CHECK — leaves draft/rejected/expired inserts, review
  UPDATEs, and account-deletion anonymization alone)
- Exception message: `POS catalog mapping verifier is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp
- Verified fixtures stamp `verified_at` + `verified_by`

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posCatalogMappingVerifiedByEvidence.test.ts` — **5/5**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1179 total / 1172 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1361**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1798** → **this PR**.

## Out of scope

- Companion POS catalog `verified_at` (#1362)
- POS catalog verified actor↔time pairing (#1374 / #1375)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1798 / #1797 / #1690–#1695 (already on tip)
