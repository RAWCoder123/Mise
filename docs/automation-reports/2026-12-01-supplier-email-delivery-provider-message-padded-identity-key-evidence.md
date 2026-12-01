# Supplier email delivery provider_message_id padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-email-delivery-provider-message-padded-identity-key-evidence-main`

## Gap

`private.supplier_email_deliveries.provider_message_id` is nullable and bounded
only by `length(...) between 1 and 512` on current main. That CHECK accepts
whitespace-only values and does not require trim-equality. The partial unique
index on `provider_message_id` where `provider_message_id is not null` can
therefore invent a padded twin beside an unpadded row. Hosted Gmail finalize
validates length and control characters but does not btrim before UPDATE; the
Edge send path passes provider message ids through without trim. Trusted direct
inserts/updates can still stamp leading/trailing spaces. Idempotent already-sent
replay and exact `provider_message_id` duplicate protection that key the stamped
id can then miss the forged twin or collide on conflict. Null remains valid for
sending/failed/unknown claims (`sent_check` still requires a non-null id only
when `status = 'sent'`).

## Change

- Domain: `invalid_provider_message_id_shape` via
  `validateSupplierEmailDeliveryProviderMessageIdEvidence` /
  `assertSupplierEmailDeliveryProviderMessageId`
- Additive BEFORE INSERT OR UPDATE tip
  `private.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence`
  requiring non-null `provider_message_id = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=11 from assertion call sites (padded / tab-padded rejects, trimmed
  accept + stored value, null accept on sending, padded twin rejected by shape,
  only trimmed identity remains, whitespace-only rejected by tip before length
  CHECK, UPDATE padded reject / trimmed accept on finalize path)

## Alone-OK

Orthogonal to supplier_orders provider_message_id padded identity tip #1399 and
POS/inventory/purchase-line tips #1282–#1286 / #1382–#1398. Soft additive with
supplier_email_deliveries `provider_message_id` ASCII-C cntrl pin #444. Does not
rewrite Gmail claim/finalize RPCs or the Edge send path. Soft contested merge:
none expected with length / cntrl CHECKs on the same column (separate
trigger/function/constraint names). Soft additive follow-up after #1399 lands:
keep tip stacks landed; scout remaining identity tables that still accept
padding.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
