# Supplier email delivery failure evidence INSERT tip (2026-11-28)

## Gap

`private.supplier_email_deliveries.last_error_code` is nullable so sending /
sent rows can omit failure text. Soft table constraints only require provider
acceptance fields when `status = 'sent'`. Hosted fail / unknown transitions
stamp a bounded slug, but direct / SECURITY DEFINER inserts can still mint
`failed` or `unknown` deliveries with null or blank `last_error_code`. Client
and service_role DML are already revoked.

## Change

- Domain: `validateSupplierEmailDeliveryFailureEvidence` → `missing_last_error_code`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-error CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1322 / ready cuts through #1651 and mise_actions
failure evidence (#1305 / #1647). Soft-seq preferred after or with #1640/#1641
when fixtures INSERT completed supplier_orders (stamp sent_by / sent_at). Soft
additive with padded last_error_code tip #1512. Existing fixtures INSERT
sending / sent rows without `last_error_code`, and failed / unknown fixture
inserts already stamp a slug.

## Verification

Recorded in the ready-cut report after local runs on this branch.
