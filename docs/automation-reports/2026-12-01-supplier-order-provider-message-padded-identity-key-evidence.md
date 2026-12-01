# Supplier order provider_message_id padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-order-provider-message-padded-identity-key-evidence-main`

## Gap

`public.supplier_orders.provider_message_id` is nullable and bounded only by
`length(...) between 1 and 512` on current main. That CHECK accepts
whitespace-only values and does not require trim-equality. The partial unique
index on `(restaurant_id, email_provider, provider_message_id)` where
`provider_message_id is not null` can therefore invent a padded twin beside an
unpadded row. Hosted Gmail finalize validates length and control characters but
does not btrim before UPDATE; the Edge send path passes provider message ids
through without trim. Trusted direct inserts/updates can still stamp
leading/trailing spaces. Idempotent already-sent replay and restaurant-scoped
duplicate-send protection that key exact `provider_message_id` can then miss the
forged twin or collide on conflict. Null remains valid for draft/unsent orders.

## Change

- Domain: `invalid_provider_message_id_shape` via
  `validateSupplierOrderProviderMessageIdEvidence` /
  `assertSupplierOrderProviderMessageId`
- Additive BEFORE INSERT OR UPDATE trigger
  `private.enforce_supplier_order_provider_message_padded_identity_key_evidence`
  requiring non-null `provider_message_id = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=11 from assertion call sites (padded / tab-padded rejects, trimmed
  accept + stored value, null accept, padded twin rejected by shape, only
  trimmed identity remains, whitespace-only rejected by tip before length CHECK,
  UPDATE padded reject, UPDATE trimmed accept)

## Alone-OK

Orthogonal to POS sale / inventory / purchase-line padded identity tips
#1282–#1286 and #1382–#1398. Soft additive with supplier_orders
`provider_message_id` ASCII-C pin #445. Does not rewrite Gmail claim/finalize
RPCs or the Edge send path. Soft contested merge: none expected with length /
cntrl CHECKs on the same column (separate trigger/function/constraint names).
Soft additive follow-up: `private.supplier_email_deliveries.provider_message_id`.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
