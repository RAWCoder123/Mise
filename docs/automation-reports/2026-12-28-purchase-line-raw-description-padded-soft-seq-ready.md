# Soft-seq ready cut: purchase-line raw item description unpadded evidence

Date: 2026-12-28 19:00Z  
Alone-OK / main tip superseded: **#1521** (ready re-cut of **#1285**)  
Soft-seq ready PR branch: `cursor/mise-purchase-line-raw-description-padded-soft-seq-ready`  
Stacked on tip **#1890** @ `f5e15872` (`cursor/mise-purchase-line-document-reference-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `4a01eb96` + migration rename past tip

## Gap

`public.purchase_lines.raw_item_description` is the durable source wording for
the line and the input to `normalized_item_key`. Hosted
`private.purchase_line_text` already btrims `rawItemDescription` before append.
Product `boundedText` also trims before normalize. On current main, the ledger
CHECK requires `length(btrim(raw_item_description)) between 1 and 500`, which
rejects soft-empty values but still accepts padded labels such as
`"  Onions  "`.

Trusted direct service_role inserts, append helpers that skip the ingest
preflight, fixtures, and future writers can still stamp padding and invent
provenance beside the trimmed store even when the normalized key still agrees.

This tip fails closed when `raw_item_description` is blank after trim or
retains leading/trailing whitespace. Length-only bounds and control-character
pins stay with their own tips. Does not rewrite `ingest_purchase_lines` or
`append_purchase_line`.

## Soft-seq recon

- Cherry-pick of `4a01eb96` onto tip **#1890** conflicted only on
  `services/domain/purchaseLines.ts` imports (tip already imports consistency
  flags / normalized-item-key / unit-pack validators). Resolved by keeping tip
  imports and adding `validatePurchaseLineRawItemDescriptionEvidence`. Body
  validation inserted cleanly before `boundedText`.
- Migration `20261126130000` →
  `20261211370000_purchase_line_raw_description_unpadded_evidence.sql`
  past tip purchase-line document reference padded `20261211360000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has purchase-line `normalized_item_key` unpadded (#1868),
  unit/pack unpadded (#1869), and document-reference padded (#1890); this tip
  targets `raw_item_description` (different column / constraint / trigger
  names). Soft additive with those tips. Tip purchase-line probes already use
  trimmed raw descriptions for direct inserts (`Onions`, `Carrots`); the tip
  normalized-item-key RPC probe intentionally pads `rawItemDescription` and
  still relies on hosted trim before insert. Feature pgTAP asserts the same
  RPC-trim behavior. No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1890 (purchase-line document reference padded /
POS integration external_location_id padded / mise-action trigger_reference
padded / activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded / supplier-delivery
padded / activity-event idempotency padded / finding-decision
client/idempotency padded / mise-action idempotency padded / action-outcome
padded / supplier-confirmation idempotency padded / restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded / recalculation
padded / purchase-decision padded / POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation reference / inventory
actor_user_id / transfer-reason / other-reason note / padded inventory
identity / blank source_reference / source allowlists / purchase-line
consistency_flags / recorded_by / supersede-target / credit-memo / credit-link /
prediction facts / supplier-email failure-evidence / mise_actions
failure-evidence). Soft additive with open document-reference cntrl preflight
#667 and purchase-line cntrl locale pin #414. Leave alone stockout reason #1541
(needs UI #366), receive #670/#1108–#1109, and approval pairing #1365/#1366. Do
not also merge #1521/#1285 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `purchaseLineRawDescriptionUnpaddedEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites — 207/207 passed
  (including dedicated)
- `npm test` — 1643 total / 1636 pass / 0 fail / 7 cancelled
  (same 7 pre-existing `recalculationCycles` `cancelledByParent` cases as tip
  #1890 @ `f5e15872`, which runs 1639/1632/0/7; this tip adds exactly +4 pass)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1890** → this PR (close #1521/#1285 when this lands; do not also merge
#1521; this already includes #1890…#1690).
