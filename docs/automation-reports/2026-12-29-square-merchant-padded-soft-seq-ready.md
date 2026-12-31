# Soft-seq ready cut: Square credential merchant_id padded identity

Date: 2026-12-29 11:00Z  
Alone-OK / main tip superseded: **#1489** (ready re-cut of **#1402**)  
Soft-seq ready PR branch: `cursor/mise-square-merchant-padded-soft-seq-ready`  
Stacked on tip **#1906** @ `b429d28b` (`cursor/mise-outreach-message-provider-message-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `8e3f68e1` → `49c7b5ff` + migration rename `cada20c2`

## Gap

`private.square_credentials.merchant_id` is NOT NULL and bounded only by
`length(...) between 1 and 128` on current main (no trim-equality). That CHECK
accepts leading/trailing whitespace and whitespace-only values of length
1–128. The unique index on `merchant_id` therefore accepts a padded twin beside
an unpadded OAuth-completed row.

Hosted OAuth complete (`private.service_complete_square_oauth`) validates length
but does not btrim before INSERT/UPDATE. Webhook merchant resolution
(`private.service_resolve_square_webhook_merchant`) compares exact equality
(`merchant_id = p_merchant_id`), so a padded stored merchant id and a trimmed
webhook merchant id diverge. Trusted direct service_role inserts/updates,
fixtures, and future writers can stamp padding and invent a parallel Square
merchant identity beside a clean OAuth credential. Webhook routing and
reconnect continuity can then miss the forged twin or collide on conflict.

This tip fails closed at the database boundary for every insert and update path
when `merchant_id` retains leading/trailing whitespace. Length bounds stay with
the existing CHECK / ASCII-C pins (#460 / #944). OAuth complete and webhook
resolve RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `8e3f68e1` onto tip **#1906** applied cleanly (no conflicts).
- Migration `20261201100000` →
  `20261211530000_square_merchant_padded_identity_key_evidence.sql`
  past tip outreach message provider_message_id padded `20261211520000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites do not INSERT/UPDATE padded
  `square_credentials.merchant_id` values outside this dedicated pgTAP file.
  Tip Square OAuth failure/failed_at/claimed_at evidence tips do not share
  merchant_id shape probes.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with Square merchant_id locale pins #460 / #944.

## Alone-OK

Orthogonal to tip stack through #1906 (outreach message provider_message_id
padded / outreach message idempotency_key padded / outreach event
provider_event_id padded / outreach event provider_message_id padded / Gmail
provider_subject padded / POS integration sync_cursor padded / mise action
rollback_reference padded / activity trigger_reference padded / restaurant
memory rule_reference padded / activity related_entity_id padded / activity
sequence_id padded / activity related_entity_type padded / Gmail OAuth
failure_code padded / Square OAuth failure_code padded / and earlier padded
identity stack). Sibling supplier-email / POS sale padded identity tips remain
orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (TS `assert.*` dedicated suite mirrors
  pgTAP plan): **10** (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file; plan(10) matches).
- Dedicated: `tests/squareMerchantPaddedIdentityKeyEvidence.test.ts` **4/4**.
- Related: `tests/square*.test.ts` **33/33**.
- `npm test`: **1709** total / **1702** pass / **0** fail / **7** cancelled
  (tip #1906 recorded 1705/1698/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=10 remains for hosted proof.

## Suggested merge order

… → **#1906** → this PR (close #1489/#1402 when it merges; do not also merge
#1489; this already includes #1906…#1690).

## Supersedes

- **#1489** / draft **#1402**
