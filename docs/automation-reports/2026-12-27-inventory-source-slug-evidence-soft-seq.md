# Inventory source slug evidence (soft-seq)

Date: 2026-12-27  
Alone-OK / main tip superseded: **#1538** (ready re-cut of draft **#1281**)  
Soft-seq branch: `cursor/mise-inventory-source-slug-evidence-soft-seq-ready`  
Stacked on tip **#1848** (`cursor/mise-inventory-event-evidence-bounds-soft-seq-ready` @ `471a1dd5`)

## Gap

`public.inventory_events.source` is required and length-bounded, but shape was
free-form before this tip. A manager JWT can mint spaces, mixed case,
punctuation, or padded labels onto the append-only ledger without comparable
Activity / write-path provenance. Product writers stamp lowercase snake_case
sources (`operator_receipt`, `supplier_delivery`, `approve_count_session`, …).

## Soft-seq change

- Cherry-pick of alone-OK `c28d61d4` onto tip #1848
- Domain: `invalid_source_shape` via `validateSourceSlugEvidence` immediately
  after `missing_source`, then tip forged-mise / approve_count_session /
  length / mismatched-operator / receipt/correction/transfer allowlists
- Hosted trigger name `inventory_events_source_slug_evidence` sorts before tip
  `reject_*` source guards, so non-slug shapes settle as the slug message in
  both domain and DB; valid-slug tip forgeries still settle distinctly
- Migration renamed `20261126090000` → `20261210940000` past tip evidence
  bounds `20261210930000`
- Transport maps hosted `22023` “source must be a slug” ahead of generic
  evidence (after tip oversized matchers)
- pgTAP operator_receipt accept stamps tip `metadata.supplier_id`
- pgTAP plan=10 from assertion call sites

## Alone-OK / soft contested

Orthogonal to reason-code slug #1537/#1279, evidence bounds #1536/#1848,
actor_user_id, and tip source allowlists / forgery guards. Soft-contested with
sibling slug tip #1537 and stockout-reason #1541 / canonical receipt #1620
after those land without soft-seq stamps.

## Verification

- `npm run typecheck` — passed
- focused source-slug suite — 8/8 passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **50**
- pgTAP plan from source: **10**; dedicated fixtures updated for tip
  `metadata.supplier_id` and non-operator case-variant slug proof
- `npm test` — 1396 total / 1389 pass / 0 fail / 7 cancelled (inherited
  withTimeout suite)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — not run in this environment (Docker/pgTAP host)
