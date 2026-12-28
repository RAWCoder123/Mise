# Soft-seq ready: reject forged approve_count_session inventory sources

## Summary

Soft-seq ready-cut of alone-OK / main tip **#1619** (ready re-cut of draft **#1262**) onto tip **#1846** @ `5c709abf`.

Managers could call `record_inventory_event` with `source = approve_count_session` on non-count (or even count) rows under a manager JWT and move on-hand while Activity looked like audited count-session approval. Only `private.service_approve_inventory_count_session` (service_role Edge path, `auth.uid()` null) stamps that label in production.

## Changes

- Domain `acceptInventoryEvent` rejects `approve_count_session` on non-count ledger events (`forged_approve_count_session_source`)
- Additive BEFORE INSERT trigger rejects the label whenever `auth.uid()` is present, covering RPC and outbox paths without breaking service-role session approval or unauthenticated fixture seeds
- Transport maps hosted `22023` “count-session provenance” ahead of tip receipt/generic evidence matchers
- Migration renamed `20261207230000` → `20261210920000` past tip forged Mise-attribution `20261210910000`
- Domain forge check evaluated after tip mise* attribution and before tip length/allowlist guards so forged count-session provenance settles distinctly from `unsupported_*_source`
- Soft-seq stamps tip allowlisted waste `reasonCode=spoilage` on the dedicated waste forge path so alphabetically earlier `inventory_events_waste_reason_evidence` does not claim the forged path first
- Soft-seq stamps tip `metadata.supplier_id` on the legitimate operator_receipt pgTAP path for operator-receipt supplier attribution

## Soft contested

Tip already has many companion `inventory_events` BEFORE INSERT tips — Alone-OK as an orthogonal additional trigger. Contested with sibling provenance/allowlist tips (#1541 stockout-reason with UI #366, #1538–#1536, #1620 canonical receipt) after those land without soft-seq stamps.

## Supersedes

**#1619** / draft **#1262**. Do not also merge #1619 when this soft-seq PR merges.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/forgedApproveCountSessionSource.test.ts`: **22**
- pgTAP plan from assertion call sites in `forged_approve_count_session_source.test.sql`: **7**

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
