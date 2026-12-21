# POS catalog mapping verified_by INSERT evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-catalog-mapping-verified-by-evidence-main`  
**Superseded by soft-seq ready cut** on
`cursor/mise-pos-catalog-mapping-verified-by-evidence-soft-seq-ready`
(stacked on tip #1798). Do not also merge this alone-OK tip.

## Gap

`public.pos_catalog_item_mappings.verified_by` is nullable so account deletion
can anonymize only the verifier while preserving the mapping's operational
history. Hosted sync writers INSERT draft rows and the review workflow later
UPDATEs into `verification_status = 'verified'` with a stamped actor, but any
insert path that reaches the table can still mint a verified claim with
`verified_by = null` — an unattributable verification that Activity / audit
analysis cannot pin to an operator. Fixture audit found verified INSERTs
without `verified_by` in `authoritative_pos_recipe_identity.test.sql` and
`purchase_approval_authority.test.sql`.

## Change

- Domain: `validatePosCatalogMappingVerifiedByEvidence` rejects
  `missing_verified_by` when verification_status is already `verified` and the
  verifier id is null, undefined, or blank.
- Additive BEFORE INSERT trigger
  `private.enforce_pos_catalog_mapping_verified_by_evidence` with the same
  rule and exception `POS catalog mapping verifier is required`.
- Intentionally **no** NOT NULL / status-implies-actor CHECK — a CHECK would
  block the auth ON DELETE SET NULL anonymization UPDATE escape.
- Does not rewrite sync writers (they INSERT draft only) or the review UPDATE
  path (already stamps `verified_by = actor_user_id`).
- Patched verified fixtures in `authoritative_pos_recipe_identity.test.sql`
  and `purchase_approval_authority.test.sql` to stamp `verified_at` /
  `verified_by`.
- pgTAP plan=9 from assertion call sites: null verified-insert reject,
  attributed verified insert accept, draft insert accept, verification UPDATE
  accept + verified_by stamp, account-deletion anonymization still clears only
  `verified_by`.

## Alone-OK

Orthogonal to tip stacks #1263–#1360 and open verified_by tips for
recipe_versions (#1310), supplier_items (#1313), ingredient substitutions
(#1309), and supplier deliveries (#1297). Soft contested merge with the
companion `verified_at` tip for this table only (different column / exception
message; shared fixture stamp already includes both fields). Draft / rejected /
expired inserts and verification UPDATEs remain allowed.

## Verification

- `npm run typecheck`
- focused verified-by suite
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
- `npm run supabase:test` — not run in this environment when Docker is unavailable
