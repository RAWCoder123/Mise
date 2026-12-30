# Inventory reason_code slug evidence (soft-seq ready)

## Alone-OK / main tip superseded

Ready re-cut **#1537** (draft **#1279**) soft-sequenced onto tip **#1849**.

## Change

When `inventory_events.reason_code` is present, require `^[a-z0-9_]{3,64}$` so
free-form / mixed-case / punctuated reasons cannot rewrite on-hand without
comparable provenance. Null remains allowed.

- Domain: `invalid_reason_code_shape` via `validateReasonCodeSlugEvidence`
- Additive BEFORE INSERT `zz_*` tip + NOT VALID CHECK
- Transport maps hosted `22023` "reason code must be a slug" ahead of generic evidence

## Soft-seq notes

- Migration retargeted `20261126070000` → `20261210950000` past tip source-slug
  `20261210940000`
- Trigger named `zz_inventory_events_reason_code_slug_evidence` so it sorts after
  tip `reject_*` / oversized / waste guards
- Domain gate runs after tip oversized reason length + waste allowlist so those
  tip settles stay distinct
- operator_receipt null-reason pgTAP stamps tip `metadata.supplier_id`

## Alone-OK

Orthogonal to tip waste allowlist, oversized evidence bounds, source slug, and
stockout reason allowlist (#1541 needs UI #366). Contested after sibling tips
land without soft-seq stamps.

## Supersedes

Close **#1537** / **#1279** when this soft-seq ready PR merges. Do not also merge
#1537; this branch already includes tip #1849…#1690.
