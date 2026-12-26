# Ingredient substitution verified_by INSERT evidence

Fail closed when `ingredient_substitutions` INSERT claims
`verification_status = 'verified'` without a non-null `verified_by`.

Additive BEFORE INSERT tip only. Preserves draft/rejected/expired inserts,
verification UPDATEs, and account-deletion anonymization
(`ON DELETE SET NULL` on `verified_by`).

Ready re-cut of draft #1309. Migration:
`20261208150000_ingredient_substitution_verified_by_evidence.sql`.
