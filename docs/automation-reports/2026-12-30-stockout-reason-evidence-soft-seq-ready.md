# Soft-seq ready cut: inventory stockout reason evidence + UI

Date: 2026-12-30 09:00Z  
Alone-OK / main tip superseded: **#1541** (ready re-cut of draft **#1271**) with UI **#366**  
Soft-seq ready PR branch: `cursor/mise-stockout-reason-evidence-soft-seq-ready`  
Stacked on tip **#1928** @ `8b82eb00` (`cursor/mise-restaurant-memory-decision-actor-time-soft-seq-ready`)

## Gap

Hosted `record_inventory_event` already accepts stockout for owner/admin/manager
and projects on-hand to zero. Tip already ships waste reason UI/DB evidence and
other-reason note evidence for waste/stockout `other`, but stockout events could
still omit or forge `reason_code`. Coverage failures were not comparable for
purchasing / inventory learning.

## Change

- Product taxonomy + UI picker from **#366** in `stockoutReasonCodes.ts` with
  EN/ES/zh-Hans catalog keys; inventory detail requires a reason before queueing
  stockout and requires a note when reason is `other` (aligns with tip #1861).
- Domain `validateStockoutEvidence` on the same module (exact stored codes, like
  tip waste evidence). `acceptInventoryEvent` rejects
  `stockout_requires_reason` / `invalid_stockout_reason` after tip waste
  allowlist and before tip reason-slug / other-reason note.
- Additive BEFORE INSERT tip + NOT VALID CHECK
- Migration `20261125221000` → `20261211750000` past tip restaurant-memory
  decision actor-time `20261211740000`
- Transport maps hosted `22023` stockout-reason messages after tip waste-reason
  matchers
- pgTAP plan=8 from assertion call sites
- Tip fixtures that accept or exercise stockout now stamp allowlisted reasons;
  forged-source fixtures stamp reasons so tip stockout-source allowlist still
  wins after alphabetical trigger ordering

## Soft-seq recon

- Soft contested: tip fixtures that previously accepted null-reason stockouts
  (zero-quantity, noop-stockout, waste-source sibling accept, operator-quantity
  queue, unsupported stockout-source accepts/direct insert). Stamped
  `under_ordered` (and notes for `other` where tip #1861 applies).
- Soft additive with tip waste reason evidence, stockout-source allowlist,
  other-reason note evidence (#1861), actor_userid evidence, and inventory
  source/reason guards already on tip.
- Did not touch contested receive #670 / #1108–#1109 or approval pairing
  #1365/#1366.

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **8**;
  `plan(8)` matches
- Dedicated `inventoryStockoutEvidence` — **8/8**
- Dedicated `stockoutReasonCodes` — **4/4**
- `npm test` — **1814** total / **1814** pass / **0** fail / **0** cancelled
  (tip #1928 recorded 1802; +12 dedicated)
- `npm run typecheck` — passed
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=8 committed from assertion
  call sites

## Suggested merge order

… → **#1928** → this PR (close **#1541** / **#1271** and draft **#366** when
this merges; do not also merge those; this already includes #1928…#1690).
