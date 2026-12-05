# Inventory correction note evidence

Date: 2026-12-05  
Branch: `cursor/mise-correction-note-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1273

## Gap

`public.record_inventory_event` accepted `correction` rows with empty or
whitespace-only `metadata`. Product writers already require a non-empty
operator note at `metadata.note`. Without a hosted fail-closed rule, a manager
JWT could move on-hand under correction semantics with no comparable explanation.

## Change

- Domain `validateCorrectionEvidence` rejects missing/blank notes
  (`correction_requires_note`).
- Additive BEFORE INSERT trigger + NOT VALID CHECK on `inventory_events`.
- Transport maps the hosted `22023` message ahead of the generic evidence matcher.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Independent of correction-source #1272, correction-reason #1274/#1542,
usage/adjustment evidence #396, and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused correction-note + ledger suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
