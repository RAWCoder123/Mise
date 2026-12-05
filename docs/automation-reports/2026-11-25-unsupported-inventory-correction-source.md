# Unsupported inventory correction source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-correction-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1272

## Gap

`record_inventory_event` accepted any trimmed `p_source` for `correction` rows.
Production writers (#345 waste correction, #350 receipt correction) stamp
`operator_correction`. A manager JWT could mint `manual`, `demo_correction`,
`Operator_Correction`, or a mismatched `operator_waste` / `operator_receipt`
label, move on-hand under today's projection, raise Activity, and forge
Activity / history write-path provenance.

## Change

- Domain: reject `unsupported_correction_source` unless exact trim
  `operator_correction`.
- Additive BEFORE INSERT trigger with the same exact message; does not
  redeclare `record_inventory_event`.
- Transport maps hosted `22023` “correction source” ahead of the generic
  evidence matcher so the device outbox settles terminally.
- Existing ledger correction fixtures stamp `operator_correction`.
- Dedicated pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to other event-type source allowlists (#1263–#1269 / #1546–#1554),
operator_* / event match #1264/#1554, product correction writers #345/#350,
and purchase-line tips. Does not touch UI, i18n, or `miseValidation`.

## Verification

- `npm run typecheck` — passed
- focused correction-source + ledger suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
