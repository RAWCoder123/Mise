# Supplier email delivery last_error_code padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded supplier email delivery last_error_code identity keys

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

Orthogonal to #1382–#1418 (including supplier_email_deliveries.provider_message_id
#1400 and supplier_email_deliveries.rfc_message_id #1401). Soft additive with
last_error_code cntrl locale pin #649 and require-on-failed #1323.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
