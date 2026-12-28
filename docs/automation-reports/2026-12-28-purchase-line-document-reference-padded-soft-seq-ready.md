# Soft-seq ready cut: purchase-line source document reference padded evidence

Date: 2026-12-28 18:00Z  
Alone-OK / main tip superseded: **#1518** (ready re-cut of **#1283**)  
Soft-seq ready PR branch: `cursor/mise-purchase-line-document-reference-padded-soft-seq-ready`  
Stacked on tip **#1889** @ `05b07970` (`cursor/mise-pos-integration-external-location-id-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `47011405` + migration rename past tip

## Gap

`public.purchase_lines.source_document_reference` is part of the durable
idempotency key `(restaurant, supplier_scope, source_document_reference,
line_index, revision)`. Hosted `ingest_purchase_lines` already nullif-trims
`p_source_document_reference` before append. On current main, the ledger CHECK
requires `length(btrim(source_document_reference)) between 1 and 200`, which
rejects soft-empty values but still accepts padded labels such as `"  INV-1  "`.

Trusted direct service_role inserts, append helpers that skip the ingest
preflight, fixtures, and future writers can still stamp padding and invent a
parallel document identity beside the trimmed label, so re-ingest of the same
invoice can record duplicate lines instead of settling as already-on-file.

This tip fails closed when `source_document_reference` is blank after trim or
retains leading/trailing whitespace. Length-only bounds and control-character
pins stay with their own tips. Does not rewrite `ingest_purchase_lines`.

## Soft-seq recon

- Cherry-pick of `47011405` onto tip **#1889** was clean (domain module,
  application ingest guard, migration, pgTAP, dedicated suite, automation
  report).
- Migration `20261126110000` →
  `20261211360000_purchase_line_document_reference_evidence.sql`
  past tip POS integration external_location_id padded `20261211350000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has purchase-line `normalized_item_key` unpadded (#1868) and
  unit/pack unpadded (#1869); this tip targets
  `source_document_reference` (different column / constraint / trigger names).
  Soft additive with those tips. Tip purchase-line probes already use trimmed
  document references (`INV-OK-TRIM`, `INV-RPC-UNIT`, supersede/credit fixtures).
  No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1889 (POS integration external_location_id
padded / mise-action trigger_reference padded / activity-event error_code
padded / mise-action error_code padded / supplier-email last_error_code padded /
finding-decision finding_id padded / activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event idempotency
padded / finding-decision client/idempotency padded / mise-action idempotency
padded / action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence). Soft
additive with open raw-description unpadded #1521/#1285, document-reference
cntrl preflight #667, and purchase-line cntrl locale pin #414. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1518/#1283 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `purchaseLineDocumentReferenceEvidence` — 3/3 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites — 190/190 passed
  (including dedicated)
- `npm test` — 1639 total / 1639 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **27**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1889** → this PR (close #1518/#1283 when this lands; do not also merge
#1518; this already includes #1889…#1690).
