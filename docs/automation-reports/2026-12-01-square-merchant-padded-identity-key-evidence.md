# Square merchant_id padded identity key evidence

Date: 2026-12-04  
Branch: `cursor/mise-square-merchant-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1402

## Gap

`private.square_credentials.merchant_id` is NOT NULL and bounded only by
`length(...) between 1 and 128` on current main — no trim-equality. The unique
index on `merchant_id` therefore accepts a padded twin beside an unpadded
OAuth-completed row. Hosted `private.service_complete_square_oauth` validates
length but does not btrim. Webhook resolve compares exact equality, so a padded
stored merchant id and a trimmed webhook merchant id diverge.

## Fix

- Domain: `invalid_merchant_id_shape` via `validateSquareMerchantIdEvidence` /
  `assertSquareMerchantId`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `merchant_id = btrim(merchant_id)`
- pgTAP plan=10 from assertion call sites
- Does not rewrite Square OAuth complete or webhook resolve RPCs

## Alone-OK

Orthogonal to #1382–#1401. Soft additive with Square merchant_id locale pins
#460 / #944.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
