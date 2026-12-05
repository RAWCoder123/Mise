# Supplier email delivery last_error_code padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-supplier-email-delivery-last-error-code-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1419

## Gap

`private.supplier_email_deliveries.last_error_code` is nullable text bounded
only by `length(...) between 1 and 80` on current main. Leading / trailing
whitespace and whitespace-only values are accepted. Hosted
`private.gmail_safe_error_code` / `service_fail_supplier_email_send` already
reject codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path
cannot stamp padding. Trusted direct inserts/updates, fixtures, and future
writers can still stamp padding and invent a durable failure label that no
longer exact-equals sibling failure labels used for audit replay, filtering,
and operator-facing failure classification (including coalesce into
`mise_actions.error_code`).

## Fix

- Domain: `invalid_error_code_shape` via
  `validateSupplierEmailDeliveryLastErrorCodeEvidence` /
  `assertSupplierEmailDeliveryLastErrorCode`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `last_error_code is null or last_error_code = btrim(last_error_code)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `gmail_safe_error_code`,
  `service_fail_supplier_email_send`, or
  `service_complete_supplier_email_send`

## Alone-OK

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision #1385/#1505, activity-event
#1386/#1506, mise-action #1387/#1504, supplier_email provider/rfc message tips
#1400/#1401, finding_id #1422/#1511, and activity trigger_type #1423/#1510.
Soft additive with last_error_code cntrl locale pin #649 and require-on-failed
#1323.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`supplierEmailDeliveryLastErrorCodePaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
