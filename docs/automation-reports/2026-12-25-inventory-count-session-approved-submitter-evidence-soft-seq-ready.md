# Soft-seq ready cut: inventory count-session approved submitter evidence

Date: 2026-12-25  
Stacked on tip **#1815** @ `5784d370`  
Branch: `cursor/mise-count-session-approved-submitter-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1651** (draft **#1321**)

## Gap

Soft CHECKs require `submitted_at` only when `status = 'submitted'`, and
`approved_at` when `status = 'approved'`. They do not require `submitted_by` on
an already-approved row. Hosted approve advances a previously submitted session
via UPDATE and inherits the stamped submitter, but direct / `service_role`
inserts can still mint `status = 'approved'` with approval evidence and
`submitted_by` null — an approval claim that never carries the submitter every
real approve inherits.

## Change

- Domain helper `validateInventoryCountSessionApprovedSubmitterEvidence`
  (`missing_submitted_by`)
- Additive migration renamed
  `20261209070000` → `20261210610000_inventory_count_session_approved_submitter_evidence.sql`
  past tip supplier email delivery failure evidence `20261210600000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-submitted_by CHECK for approved rows
- Does not rewrite begin / submit / approve / cancel writers
- Does not require `submitted_by` for in_progress / submitted / cancelled
  inserts
- Approve UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `10ce650d` onto tip **#1815** was clean.

- Attributed approved accept already stamps `submitted_by` / `submitted_at` /
  `approved_by` / `started_by`
- Tip has no sibling `inventory_count_sessions` INSERT fixtures that mint
  `approved` without submitter evidence
- Leave in_progress / submitted / cancelled inserts alone
- Orthogonal to tip stacks through #1815 (supplier email delivery failure /
  recipe confirmed-by / outreach / OAuth / POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **30**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1248** total / **1248** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1651 / #1321** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
