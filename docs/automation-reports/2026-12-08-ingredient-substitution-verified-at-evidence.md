# Ingredient substitution verified_at INSERT evidence

Fail closed when `ingredient_substitutions` INSERT claims
`verification_status = 'verified'` without a non-null `verified_at`.

Additive BEFORE INSERT tip only. Preserves draft/rejected/expired inserts,
verification UPDATEs, and account-deletion anonymization
(`ON DELETE SET NULL` on `verified_by`, preserving `verified_at`).

Ready re-cut of draft #1312. Migration:
`20261208160000_ingredient_substitution_verified_at_evidence.sql`.
