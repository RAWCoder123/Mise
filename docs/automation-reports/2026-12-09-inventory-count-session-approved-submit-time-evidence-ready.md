# Ready cut: inventory count-session approved submit-time evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-count-session-approved-submit-time-evidence-ready`  
Ready re-cut of draft **#1320**

## Gap

Soft CHECKs require `submitted_at` only when `status = 'submitted'`, and
`approved_at` when `status = 'approved'`. They do not require `submitted_at` on
an already-approved row. Hosted approve advances a previously submitted session
via UPDATE and inherits the stamped submit timestamp, but direct /
`service_role` inserts can still mint `status = 'approved'` with approval
evidence and `submitted_at` null — an approval claim that never carries the
submit time every real approve inherits. Client DML is already revoked;
service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateInventoryCountSessionApprovedSubmitTimeEvidence`
  (`missing_submitted_at`)
- Additive migration
  `20261210620000_inventory_count_session_approved_submit_time_evidence.sql`
  (soft-seq renamed past tip approved submitter evidence `20261210610000`;
  originally `20261209060000` past `20261209050000` sales-import failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-submitted_at CHECK for approved rows
- Does not rewrite begin / submit / approve / cancel writers
- Does not require `submitted_at` for in_progress / submitted / cancelled
  inserts
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1320** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1322 / ready cuts through #1649, locale /
ASCII-C pins, inventory / purchase-line / supplier-delivery / activity actor
tips, and sales_imports failure tip (#1322 / #1649). Soft-seq preferred after
#1628 (#1296 ready) when stacking on the shared `inventory_count_sessions`
BEFORE INSERT tip surface — stamp `submitted_at` on #1628's attributed
approved fixture. This tip's attributed approved accept already stamps
`approved_by` / `started_by` / `submitted_by`, so it does not regress
#1627/#1628/#1321 when stacked. Soft-seq preferred before or with #1321
(approved `submitted_by`) — both share the approved-insert tip surface.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1320**.

Deploy the additive migration before hosted use.
