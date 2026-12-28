# Soft-seq ready cut: mise action trigger_type padded identity key evidence

Date: 2026-12-27 17:00Z  
Alone-OK / main tip superseded: **#1471** (ready re-cut of draft **#1426**)  
Soft-seq ready PR branch: `cursor/mise-action-trigger-type-padded-soft-seq-ready`  
Stacked on tip **#1864** @ `1574c3c4` (`cursor/mise-supplier-confirmation-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `ebe435e9` with tip recon

## Gap

`public.mise_actions.trigger_type` is nullable text with no shape CHECK on
current main. Leading/trailing whitespace and whitespace-only values are
accepted. Hosted writers stamp unpadded correlational trigger classes such as
`supplier_order_drafted`, so the happy path stores a trimmed trigger identity
(or null when unset). Trusted direct inserts/updates, fixtures, and future
writers can still stamp padding and invent a durable trigger identity that no
longer exact-equals sibling `activity_events.trigger_type` / operating-plan
correlation used for audit replay and filtering.

## Soft-seq recon

- Cherry-pick of `ebe435e9` applied cleanly onto tip **#1864** (no conflicts;
  tip inventory ledger / supplier-confirmation files untouched).
- Migration `20261202090000` →
  `20261211110000_mise_action_trigger_type_padded_identity_key_evidence.sql`
  past tip supplier confirmation padded `20261211100000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: null remains valid; trimmed trigger types
  already accepted; decision / failure RPCs not rewritten.

## Alone-OK

Orthogonal to tip stack through #1864 (supplier confirmation padded /
inventory actor_user_id / transfer-reason / other-reason note / padded
inventory identity / blank source_reference / source allowlists) and to
mise_actions.idempotency_key #1387 / trigger_reference #1410 /
activity_events.trigger_type #1423. Soft additive with trigger_type cntrl
locale pin #577. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `miseActionTriggerTypePaddedIdentityKeyEvidence` suite — 4/4 passed
- related padded / identity-key suites — 37/37 passed
- `npm test` — 1498 total / 1498 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **33**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1864** → this soft-seq PR (close #1471/#1426 when this lands; do not also
merge #1471; this already includes #1864…#1690).
