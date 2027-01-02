# Inventory count-session workflow time evidence

Date: 2026-11-29  
Branch: `cursor/mise-count-session-workflow-time-evidence-main`  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft CHECKs on `inventory_count_sessions` require `submitted_at` / `approved_at` /
`cancelled_at` only when status is already `submitted` / `approved` /
`cancelled`. They do not require those timestamps when the matching workflow
actor is already stamped. Direct / SECURITY DEFINER INSERT can therefore mint
`submitted_by` / `approved_by` / `cancelled_by` with a null matching time —
including on `in_progress` rows, or `submitted_by` on an `approved` row where
soft CHECKs never demand submit time.

## Change

- Domain `validateInventoryCountSessionWorkflowTimeEvidence` →
  `missing_submitted_at` / `missing_approved_at` / `missing_cancelled_at`
- Additive BEFORE INSERT tip only (no actor-implies-time CHECK)
- Exceptions:
  - `Inventory count session submit time is required`
  - `Inventory count session approval time is required`
  - `Inventory count session cancel time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1367, including workflow-actor tip #1296
(terminal status ⇒ actor), starter attribution #1295, and approved-submit tips
#1320/#1321. Soft contested merge: #1296 attributed fixtures already stamp
matching times; #1320/#1321 approved fixtures already stamp `submitted_at`.
Does not rewrite begin/submit/approve/cancel writers. Null-actor inserts and
account-deletion anonymization UPDATEs remain allowed.

## Verification

- `npm run typecheck`
- focused workflow-time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
