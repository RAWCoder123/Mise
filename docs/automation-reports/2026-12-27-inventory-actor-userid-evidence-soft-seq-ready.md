# Soft-seq ready cut: inventory actor_user_id evidence

Date: 2026-12-27 16:00Z  
Alone-OK / main tip superseded: **#1522** (ready re-cut of draft **#1280**)  
Soft-seq ready PR branch: `cursor/mise-inventory-actor-userid-evidence-soft-seq-ready`  
Stacked on tip **#1862** @ `7231a05a` (`cursor/mise-transfer-reason-evidence-soft-seq-ready`)  
Feature commit: cherry-pick of `0e18567e` with tip recon

## Gap

`inventory_events.actor_user_id` is nullable so account deletion can anonymize
history. Hosted `record_inventory_event` stamps `auth.uid()`, but any insert
path that reaches the table (service_role helpers, outbox, future writers) can
mint an append-only ledger row that rewrites on-hand with
`actor_user_id = null` — an unattributable stock change that Activity / audit
analysis cannot pin to an operator.

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` /
  `inventoryEventTransport.ts` (retained tip transfer-location +
  quantity_moved + receipt/correction/transfer/waste/stockout/usage/adjustment
  allowlists + forged-mise / approve_count_session / mismatched-operator /
  slug / bounds / supplier-delivery / correction-reason / correction-note /
  blank source_reference / padded identity-key / other-reason note /
  transfer-reason guards; actor matcher after tip other-reason note /
  identity-key / allowlist matchers and ahead of tip length / waste-reason /
  generic evidence).
- Migration `20261126080000` → `20261211090000_inventory_actor_userid_evidence.sql`
  past tip transfer-reason `20261211080000`.
- No tip fixture stamps required: actor validation runs first; dedicated
  accept path already uses a real manager actor and tip
  `operator_adjustment` source.

## Alone-OK

Orthogonal to transfer-reason #1544/#1862, other-reason note #1543/#1861,
padded identity #1509/#1860, blank source_reference #1517/#1859, source /
reason allowlists, and purchase-line tips. Contested later only if a sibling
tip intentionally mints null-actor inserts. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated actor_userid suite — 7/7 passed
- related inventory evidence suites — 233/233 passed
- `npm test` — 1490 total / 1490 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **28**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1862** → this soft-seq PR (close #1522/#1280 when this lands; do not also
merge #1522; this already includes #1862…#1690).
