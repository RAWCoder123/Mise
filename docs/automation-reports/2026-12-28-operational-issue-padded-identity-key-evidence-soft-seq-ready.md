# Soft-seq ready cut: operational-issue padded identity key evidence

Date: 2026-12-28 01:00Z  
Alone-OK / main tip superseded: **#1499** (ready re-cut of draft **#1391**)  
Soft-seq ready PR branch: `cursor/mise-operational-issue-padded-soft-seq-ready`  
Stacked on tip **#1872** @ `fa8c1c64` (`cursor/mise-recalculation-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `7d5a9e1e` → `47b9d7c6` + rename `06c7e63e`

## Gap

`public.operational_issues.dedupe_key` is NOT NULL with a `length(trim(...))`
CHECK on current main. Hosted writers already mint unpadded keys such as
`format('inventory-risk:%s', inventory_item_id)`, but every other insert path
(service_role direct inserts, future writers) can still stamp leading/trailing
whitespace onto that identity column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, dedupe_key)` invents a parallel identity beside the unpadded
hosted row. Replay then conflicts with the hosted store, and a padded twin of
an existing trimmed key invents a second durable identity for the same issue.

## Soft-seq recon

- Cherry-pick of `7d5a9e1e` onto tip **#1872** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261130220000` →
  `20261211190000_operational_issue_padded_identity_key_evidence.sql`
  past tip recalculation padded `20261211180000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `operational_issues` padded-identity CHECK or trigger on
  `dedupe_key`; no tip fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1872 (recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link / prediction facts). Soft additive with #456 (ASCII COLLATE C pin on
the same key column). Orthogonal to related-entity tip #1424/#1474. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1499/#1391 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `operationalIssuePaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / operational-issue suites — 61/61 passed
- `npm test` — 1543 total / 1536 pass / 0 fail / 7 cancelled (pre-existing
  withTimeout / recalculationCycles #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **26**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1872** → this soft-seq PR (close #1499/#1391 when this lands; do not also
merge #1499; this already includes #1872…#1690).
