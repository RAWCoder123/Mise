# POS catalog mapping verified_at INSERT evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-catalog-mapping-verified-at-evidence-main`

## Gap

`public.pos_catalog_item_mappings.verified_at` is nullable so draft / rejected /
expired rows can leave the timestamp null until a later verification UPDATE.
Hosted sync writers INSERT draft rows and the review workflow later UPDATEs into
`verification_status = 'verified'` with a stamped `verified_at`, but any insert
path that reaches the table can still mint a verified claim with
`verified_at = null` — a verification that Activity / audit analysis cannot
place in time. Fixture audit found verified INSERTs without `verified_at` in
`authoritative_pos_recipe_identity.test.sql` and
`purchase_approval_authority.test.sql`.

## Change

- Domain: `validatePosCatalogMappingVerifiedAtEvidence` rejects
  `missing_verified_at` when verification_status is already `verified` and the
  timestamp is null, undefined, or blank.
- Additive BEFORE INSERT trigger
  `private.enforce_pos_catalog_mapping_verified_at_evidence` with the same
  rule and exception `POS catalog mapping verification time is required`.
- Intentionally **no** NOT NULL / status-implies-timestamp CHECK — tip stays
  INSERT-only and orthogonal to the companion verified_by actor tip and to
  account-deletion anonymization (`ON DELETE SET NULL` on `verified_by` only).
- Does not rewrite sync writers (they INSERT draft only) or the review UPDATE
  path (already stamps `verified_at = decision_time`).
- Patched verified fixtures in `authoritative_pos_recipe_identity.test.sql`
  and `purchase_approval_authority.test.sql` to stamp `verified_at` /
  `verified_by`.
- pgTAP plan=9 from assertion call sites: null verified-insert reject,
  time-stamped verified insert accept, draft insert accept, verification UPDATE
  accept + verified_at stamp, account-deletion anonymization clears only
  `verified_by` while preserving `verified_at`.

## Alone-OK

Orthogonal to tip stacks #1263–#1361 and open verified_at tips for other
tables. Soft contested merge with companion verified_by tip #1361 for this
table only (different column / exception message; shared fixture stamp already
includes both fields). Draft / rejected / expired inserts and verification
UPDATEs remain allowed.

## Verification

- `npm run typecheck`
- focused verified-at suite
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
- `npm run supabase:test` — not run in this environment when Docker is unavailable
