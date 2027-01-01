# Ready cut: inventory count-session approved submitter evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-count-session-approved-submitter-evidence-ready`  
Ready re-cut of draft **#1321**

## Gap

Soft CHECKs require `submitted_at` only when `status = 'submitted'`, and
`approved_at` when `status = 'approved'`. They do not require `submitted_by` on
an already-approved row. Hosted approve advances a previously submitted session
via UPDATE and inherits the stamped submitter, but direct / `service_role`
inserts can still mint `status = 'approved'` with approval evidence and
`submitted_by` null — an approval claim that never carries the submitter every
real approve inherits. Client DML is already revoked; service_role / direct
INSERT paths still reach the table.

## Change

- Domain helper `validateInventoryCountSessionApprovedSubmitterEvidence`
  (`missing_submitted_by`)
- Additive migration
  `20261210610000_inventory_count_session_approved_submitter_evidence.sql`
  (soft-seq renamed past tip supplier email delivery failure evidence
  `20261210600000`; originally `20261209070000` past `20261209060000`
  approved submit-time tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-submitted_by CHECK for approved rows
- Does not rewrite begin / submit / approve / cancel writers
- Does not require `submitted_by` for in_progress / submitted / cancelled
  inserts
- Does not block account-deletion anonymization (`ON DELETE SET NULL`)
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1321** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1322 / ready cuts through #1650, locale /
ASCII-C pins, inventory / purchase-line / supplier-delivery / activity actor
tips, and sales_imports failure tip (#1322 / #1649). Soft-seq preferred after
#1628 / #1650 when stacking on the shared `inventory_count_sessions` BEFORE
INSERT tip surface — #1628's attributed approved fixture is already soft-seq
stamped with `submitted_by` / `submitted_at`. This tip's attributed approved
accept also stamps `approved_by` / `started_by` / `submitted_at`, so it does
not regress #1627/#1628/#1650 when stacked.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1321**.

Deploy the additive migration before hosted use.
