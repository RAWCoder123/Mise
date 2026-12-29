# Soft-seq ready cut: purchase-decision padded identity key evidence

Date: 2026-12-27 23:00Z  
Alone-OK / main tip superseded: **#1497** (ready re-cut of draft **#1393**)  
Soft-seq ready PR branch: `cursor/mise-purchase-decision-padded-soft-seq-ready`  
Stacked on tip **#1870** @ `0d595ff3` (`cursor/mise-pos-location-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `00d3c249` → `77cd8e21` + rename `7a9e5bef`

## Gap

`public.purchase_decision_events.source_event_key` is NOT NULL with a
`length(source_event_key) between 8 and 200` CHECK on current main. Hosted
writers already mint unpadded keys such as
`'audit_log:' || source_audit_log_id::text`, but every other insert path
(trusted direct inserts, future writers, compensation callers that pass an
explicit key) can still stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, source_event_key)` invents a parallel identity beside the
unpadded hosted row. Replay then conflicts with the hosted store, and
pattern/learning joins that assume one audit identity can see a forged twin.

## Soft-seq recon

- Cherry-pick of `00d3c249` onto tip **#1870** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261201010000` →
  `20261211170000_purchase_decision_padded_identity_key_evidence.sql`
  past tip POS location padded `20261211160000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `purchase_decision_events` padded-identity CHECK or trigger;
  no tip fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1870 (POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation / inventory actor_user_id /
transfer-reason / other-reason note / padded inventory identity / blank
source_reference / source allowlists / purchase-line consistency_flags /
recorded_by / supersede-target / credit-memo / credit-link / prediction facts).
Soft additive with #451 (ASCII COLLATE C pin on the same column). Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1497/#1393 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `purchaseDecisionPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / purchase-decision memory suites — 69/69 passed
- `npm test` — 1529 total / 1522 pass / 0 fail / 7 cancelled (inherited withTimeout / recalculationCycles #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **26**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1870** → this soft-seq PR (close #1497/#1393 when this lands; do not also
merge #1497; this already includes #1870…#1690).
