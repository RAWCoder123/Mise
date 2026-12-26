# Purchase order submitted_at INSERT evidence

Fail closed when `purchase_orders` INSERT claims `status = 'submitted'` or
`status = 'received'` without a non-null `submitted_at`.

Additive BEFORE INSERT tip only. Preserves draft/cancelled inserts and submit
UPDATEs. Intentionally no NOT NULL / status-implies-timestamp CHECK.

Ready re-cut of draft #1315. Migration:
`20261208170000_purchase_order_submitted_at_evidence.sql`.
