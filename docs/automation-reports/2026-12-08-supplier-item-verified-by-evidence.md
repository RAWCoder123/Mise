# Supplier item verified_by INSERT evidence

Fail closed when `supplier_items` INSERT claims
`verification_status = 'verified'` without a non-null `verified_by`.

Additive BEFORE INSERT tip only. Preserves draft/rejected/expired inserts,
verification UPDATEs, and account-deletion anonymization
(`ON DELETE SET NULL` on `verified_by`).

Ready re-cut of draft #1313. Migration:
`20261208130000_supplier_item_verified_by_evidence.sql`.
