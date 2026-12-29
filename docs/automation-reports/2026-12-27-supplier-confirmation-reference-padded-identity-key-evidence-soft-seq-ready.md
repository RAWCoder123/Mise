# Soft-seq ready cut: supplier confirmation reference padded identity key evidence

Date: 2026-12-27 17:00Z  
Alone-OK / main tip superseded: **#1473** (ready re-cut of draft **#1425**)  
Soft-seq ready PR branch: `cursor/mise-supplier-confirmation-padded-soft-seq-ready`  
Stacked on tip **#1863** @ `8450fc64` (`cursor/mise-inventory-actor-userid-evidence-soft-seq-ready`)  
Feature commit: cherry-pick of `d8e0829e` with tip recon

## Gap

`public.supplier_order_confirmations.confirmation_reference` is nullable text
with no shape CHECK on current main. Leading/trailing whitespace and
whitespace-only values are accepted. Hosted
`private.service_record_supplier_confirmation` already stores
`nullif(left(trim(p_confirmation_reference), 512), '')`, so the happy path
stores a trimmed vendor confirmation reference (or null). Trusted direct
inserts, fixtures, and future writers can still stamp padding and invent a
durable confirmation reference that no longer exact-equals sibling
confirmation / activity correlation used for audit replay and filtering.

## Soft-seq recon

- Cherry-pick of `d8e0829e` applied cleanly onto tip **#1863** (no conflicts;
  tip inventory ledger / transport files untouched).
- Migration `20261202080000` →
  `20261211100000_supplier_confirmation_reference_padded_identity_key_evidence.sql`
  past tip actor_user_id `20261211090000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: null remains valid; trimmed references
  already accepted; hosted RPC still trims before insert.

## Alone-OK

Orthogonal to tip inventory ledger stack through #1863 (actor_user_id /
transfer-reason / other-reason note / padded inventory identity / blank
source_reference / source allowlists) and to supplier_order_confirmations
idempotency_key #1389. Soft additive with confirmation_reference cntrl locale
pin #604. Leave alone stockout reason #1541 (needs UI #366), mise action
trigger_type padded #1471 (next soft-seq candidate), receive #670/#1108–#1109,
and approval pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierConfirmationReferencePaddedIdentityKeyEvidence` suite — 4/4 passed
- related padded / confirmation identity suites — 21/21 passed
- `npm test` — 1494 total / 1494 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1863** → this soft-seq PR (close #1473/#1425 when this lands; do not also
merge #1473; this already includes #1863…#1690).
