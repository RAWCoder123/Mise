# Inventory count-session workflow time⇒actor evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-inventory-count-session-workflow-time-actor-evidence-main`

## Gap

Soft CHECKs require `submitted_at` / `approved_at` / `cancelled_at` only when
`inventory_count_sessions.status` is already terminal. Soft status tip #1296
requires matching actors only for terminal status. Direct INSERT can still mint
workflow timestamps without matching actors on `in_progress` (or any) rows.
Hosted submit / approve / cancel writers stamp actor and time together via
UPDATE. Dual of status⇒actor tip (#1296); companion dual of actor⇒time tip
(#1368).

## Change

- Domain `validateInventoryCountSessionWorkflowTimeActorEvidence` →
  `missing_submitted_by` / `missing_approved_by` / `missing_cancelled_by`
- Additive BEFORE INSERT tip only (no time-implies-actor CHECK)
- Exceptions reuse #1296 messages:
  - `Inventory count session submitter is required`
  - `Inventory count session approver is required`
  - `Inventory count session canceller is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1371, including #1296 / #1320 / #1321 / #1368.
Soft contested merge: terminal fixtures already stamp matching pairs.
Null-time inserts and account-deletion anonymization UPDATEs remain allowed.

## Verification

- `npm run typecheck`: passed
- focused workflow-time-actor suite: 4/4 passed
- `npm test`: 687 total / 680 pass / 0 fail / 7 cancelled
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
- Docker unavailable for `npm run supabase:test` in this environment
