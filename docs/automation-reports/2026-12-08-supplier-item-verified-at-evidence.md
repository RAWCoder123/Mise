# Supplier item verified_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-item-verified-at-evidence-ready`  
Ready re-cut of draft **#1314**

## Gap

`public.supplier_items.verified_at` is nullable so draft / rejected /
expired inserts legitimately leave it null until a later verification UPDATE
stamps the timestamp. Account deletion clears only `verified_by`
(`ON DELETE SET NULL`) and preserves `verified_at`. Client DML is revoked, but
any insert path that reaches the table (service_role / direct SQL) can still
mint a verified claim with `verified_at = null` — a verification that Activity /
audit analysis cannot place in time.

## Change

- Domain: `validateSupplierItemVerifiedAtEvidence` rejects
  `missing_verified_at` when status is already `verified` and the timestamp is
  null, undefined, or blank.
- Additive BEFORE INSERT trigger
  `private.enforce_supplier_item_verified_at_evidence` with the same rule.
- Intentionally **no** NOT NULL / status-implies-timestamp CHECK — tip stays
  INSERT-only and orthogonal to the companion verified_by actor tip
  (#1313 / ready #1633).
- Does not rewrite any verify writer.
- pgTAP plan=9 from assertion call sites: null verified-insert reject,
  time-stamped verified insert accept (also stamps `verified_by` for contested
  merge with #1633), draft insert accept, verification UPDATE accept +
  verified_at stamp, account-deletion anonymization clears only `verified_by`
  while preserving `verified_at`.

## Alone-OK

Companion to supplier-item verified_by (#1313 / ready #1633). Orthogonal to
ingredient-substitution verified_at (#1312), recipe-version verified_at
(#1311 / ready #1632), and supplier-item time↔actor pairing tips (#1528/#1529).
Soft-sequential preferred if another `supplier_items` BEFORE INSERT tip merges
first (including #1633).
