# Supplier email delivery RFC message id padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-email-delivery-rfc-message-padded-identity-key-evidence-main`

## Gap

`private.supplier_email_deliveries.rfc_message_id` is NOT NULL and bounded only by `length(...) between 6 and 512` plus a cntrl CHECK. It does not require trim-equality, so leading/trailing whitespace and whitespace-only values of length 6–512 are accepted.

Hosted claim (`private.service_claim_supplier_email_send`) validates length and control characters but does not btrim. Reclaim compares exact inequality (`delivery.rfc_message_id <> p_rfc_message_id`), so a padded stored Message-Id and a trimmed reclaim Message-Id diverge. Trusted direct service_role inserts/updates can invent a parallel RFC Message-Id identity beside a clean claim.

## Fix

- Domain: `invalid_rfc_message_id_shape` via `validateSupplierEmailDeliveryRfcMessageIdEvidence` / `assertSupplierEmailDeliveryRfcMessageId`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring `rfc_message_id = btrim(rfc_message_id)`
- pgTAP plan=10 from assertion call sites
- Does not rewrite claim/finalize RPCs or Edge send

## Alone-OK

Orthogonal to #1400 (`provider_message_id` on the same table) and #1382–#1399. Soft additive with RFC Message-Id cntrl locale pins #418 / #427.

## Verification

- `npm run typecheck` passed
- focused suite 4/4 passed
- `npm test`: 687 / 680 pass / 0 fail / 7 cancelled
- `npm run security:static` + `security:backend` + `design:static` passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
