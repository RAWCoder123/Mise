# Usage / adjustment ledger evidence authority

Date: 2026-12-05  
Branch: `cursor/mise-usage-adjustment-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #396

## Gap

Hosted `record_inventory_event` already accepts `usage` and `adjustment` for
owner/admin/manager. Projection subtracts usage and applies adjustments as
signed deltas. Without bounded evidence, a manager JWT could rewrite on-hand
under those semantics with no comparable audit taxonomy.

Product writers (#365 usage UI, #348 adjustment UI) already stamp allowlisted
reasons and a required note. This closes the hosted fail-closed gap those
stacks intentionally left to a migration.

## Change

- Domain: `inventoryUsageAdjustmentEvidence.ts` allowlists + note helper.
  `acceptInventoryEvent` rejects incomplete usage/adjustment evidence.
- Additive BEFORE INSERT trigger + NOT VALID reason CHECKs (does not rewrite
  history; does not replace `record_inventory_event`).
- Domain, migration-pin, and dedicated pgTAP coverage.
- Existing ledger projection fixture updated to carry valid usage evidence.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to usage-source #1267, adjustment-source #1268, waste/stockout/
transfer/correction reason allowlists, other-note #1275, and purchase-line
tips. Does not touch client UI / `miseValidation` / i18n (#365/#348).

## Verification

- `npm run typecheck` — passed
- focused usage-adjustment evidence suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
