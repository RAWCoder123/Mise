# Soft-seq ready cut: inventory transfer location evidence

Date: 2026-12-26  
Stacked on tip **#1841** @ `74ce4e72`  
Branch: `cursor/mise-transfer-location-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1556** (draft lineage via ready re-cut)

## Gap

Hosted `public.record_inventory_event` already accepts `transfer` for
owner/admin/manager. Without bounded station provenance, a manager JWT can
rewrite stock under transfer semantics with missing or free-form metadata that
cannot be compared for Activity / station-transfer analysis. The production
`transfer_inventory` writer stamps distinct UUID
`metadata.from_storage_location_id` / `metadata.to_storage_location_id`.

## Change

- Domain helper `validateTransferLocationEvidence`
  (`transfer_requires_locations` / `invalid_transfer_locations`)
- Transport maps the hosted exception strings to those terminal outbox reasons
  ahead of the generic `evidence` substring
- Additive migration renamed
  `20261126050000` → `20261210870000_inventory_transfer_location_evidence.sql`
  past tip activity user-actor evidence `20261210860000`
- BEFORE INSERT tip + NOT VALID CHECK (history never rewritten)
- Does not create `storage_locations` or enforce FK membership
- Tip zero-quantity suite stamps distinct UUID from/to location ids on its
  accepted transfer fixture for Alone-OK with this tip
- Tip `inventoryLedger` domain test stamps the same provenance on its accepted
  zero-quantity transfer for Alone-OK with this tip
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `aef6d8ea` onto tip **#1841** needed conflict resolution in
`inventoryLedger.ts` and `inventoryEventTransport.ts` (tip already carries
waste / receipt-source / supplier-delivery / zero-quantity / clock guards).
Transfer-location validation was kept after tip zero-quantity and before tip
waste / supplier-delivery guards.

- Tip already has many companion `inventory_events` BEFORE INSERT tips
  (waste reason, receipt sources, supplier delivery provenance, zero quantity,
  future/far-past clocks, correction supersede target, identity length bounds,
  etc.) — Alone-OK as an orthogonal additional trigger
- Tip `inventory_event_zero_quantity` accepted a bare transfer without location
  metadata — soft contested Alone-OK; stamped distinct UUID from/to ids
- Tip `storage_locations_transfer` uses `transfer_inventory` (already stamps
  locations) — Alone-OK
- Tip purchase-line / activity / count-session / restaurant-memory /
  recipe-version / supplier-item / ingredient-substitution / purchase-order /
  setup-attachment / autonomy / supplier-order / delivery / mise_actions /
  sales_imports / outreach evidence tips target other tables — orthogonal
- Contested with transfer-reason #1544 / transfer-source #1553 after those land
  without soft-seq stamps (their fixtures use `metadata: {}` and would then
  need distinct UUID from/to location ids)
- Orthogonal to tip stacks through #1841 (activity user-actor / count-session
  started-by / workflow-actor / restaurant-memory / recipe-version /
  supplier-item / ingredient-substitution / purchase-order / setup-attachment /
  autonomy / supplier-order / delivery / mise_actions / sales_imports /
  purchase-line recorded_by / supersede-target / credit-memo / credit-link /
  consistency_flags)

## Verification

- Assertion call sites from source: TS `assert.*` **42**; pgTAP plan **9**
- focused suite — **12/12** passed (transfer-location + zero-quantity migration);
  tip `inventoryLedger` zero-quantity transfer fixture stamped for Alone-OK
- `npm test` — **1356** total / **1356** pass / **0** fail / **0** cancelled
  after Alone-OK ledger stamp (pre-stamp: 1 fail on bare zero-quantity transfer
  accept)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1556** (and draft lineage) — close those when this merges; do not
also merge them. Older soft-seq **#1771** is purchase-line recorded_by, not this
tip.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1841** → **this PR** (close #1556 when this merges; #1841 already
includes #1840…#1690 and purchase-line recorded_by).
