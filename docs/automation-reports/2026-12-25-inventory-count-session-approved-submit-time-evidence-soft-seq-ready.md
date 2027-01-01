# Soft-seq ready cut: inventory count-session approved submit-time evidence

Date: 2026-12-25  
Stacked on tip **#1816** @ `59e3863f`  
Branch: `cursor/mise-count-session-approved-submit-time-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1650** (draft **#1320**)

## Gap

Soft CHECKs require `submitted_at` only when `status = 'submitted'`, and
`approved_at` when `status = 'approved'`. They do not require `submitted_at` on
an already-approved row. Hosted approve advances a previously submitted session
via UPDATE and inherits the stamped submit timestamp, but direct /
`service_role` inserts can still mint `status = 'approved'` with approval
evidence and `submitted_at` null — an approval claim that never carries the
submit time every real approve inherits.

## Change

- Domain helper `validateInventoryCountSessionApprovedSubmitTimeEvidence`
  (`missing_submitted_at`)
- Additive migration renamed
  `20261209060000` → `20261210620000_inventory_count_session_approved_submit_time_evidence.sql`
  past tip approved submitter evidence `20261210610000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-submitted_at CHECK for approved rows
- Does not rewrite begin / submit / approve / cancel writers
- Does not require `submitted_at` for in_progress / submitted / cancelled
  inserts
- Approve UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `a435d72b` onto tip **#1816** was clean.

- Attributed approved accept already stamps `submitted_by` / `submitted_at` /
  `approved_by` / `started_by`
- Soft-seq stamps `submitted_by` on the null `submitted_at` reject probe so tip
  #1816's submitter guard does not shadow the submit-time error message
- Tip sibling approved submitter fixtures already stamp `submitted_at` on the
  null-`submitted_by` reject probe and both fields on the attributed accept
- Leave in_progress / submitted / cancelled inserts alone
- Orthogonal to tip stacks through #1816 (approved submitter / supplier email
  delivery failure / recipe confirmed-by / outreach / OAuth / POS catalog
  evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **29**; pgTAP plan **9**
- focused suite — **4/4** passed (both count-session evidence suites **8/8**)
- `npm test` — **1252** total / **1245** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1650 / #1320** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
