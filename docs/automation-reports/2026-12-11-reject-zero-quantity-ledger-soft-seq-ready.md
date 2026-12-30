# Soft-seq ready: reject zero-quantity ledger movements (2026-12-11 09:00Z)

## Summary

Soft-seq ready cut of draft **#1119** (reject zero-quantity inventory ledger movements) onto ready tip **#1700** (per-line put-away / receive-waste station attribution / storage locations).

**Supersedes draft #1119** (and historical #374). Do not also merge those drafts. Close #1119 when this lands.

## Soft-seq

- Base tip: #1700 (`cursor/mise-receive-per-line-putaway-soft-seq-ready` @ `ce34145f`)
- Cherry-pick: `99a9c39c` auto-merged cleanly
- Recon: exempt `event_type=transfer` from zero-quantity rejection so station transfers (quantity 0 by contract) remain valid alongside `private.enforce_transfer_event_invariants`
- Ready branch: `cursor/mise-reject-zero-quantity-ledger-soft-seq-ready`

## Why the recon

#1119 originally rejected zero-quantity transfer rows. The storage-locations tip inserts transfer ledger rows with quantity 0 so restaurant on-hand never inflates. Without the exemption, CHECK + BEFORE INSERT would block every station transfer.

## Changes vs draft #1119

- Domain allowlist: count, stockout, **transfer**
- CHECK: `event_type in ('count', 'stockout', 'transfer')` … adjustments/corrections still nonzero
- Trigger exception message names the transfer exemption
- pgTAP plan 10 with zero transfer accepted + zero adjustment rejected
- Static pins assert transfer migration still requires quantity 0

## Verification

- `npm run typecheck`
- Focused ledger / transport / migration tests
- `npm test`
- `npm run security:static`
- `npm run security:backend`
