# Soft-seq ready cut: outreach agent run completed/failed completed_at evidence

Date: 2026-12-25  
Stacked on tip **#1812** @ `92773e87`  
Branch: `cursor/mise-outreach-agent-run-completed-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1664** (draft **#1329**)

## Gap

`public.outreach_agent_runs.completed_at` is nullable so running rows can omit
completion time. Soft table constraints do not require `completed_at` when
status is `completed` or `failed`. Hosted completion and failure transitions
stamp `completed_at` on UPDATE, but direct / service_role inserts can still
mint untimed terminal runs. Authenticated client DML is already revoked;
service_role retains INSERT.

## Change

- Domain helper `validateOutreachAgentRunCompletedAtEvidence`
  (`missing_completed_at`)
- Additive migration renamed
  `20261209200000` → `20261210580000_outreach_agent_run_completed_at_evidence.sql`
  past tip agent-run failure evidence `20261210570000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Does not rewrite the outreach-agent writer
- Running inserts and complete / fail UPDATEs remain allowed
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `e99a56cd` onto tip **#1812** was clean.

- stamp `error_summary` on failed success fixtures for tip **#1812** /
  alone-OK **#1662**
- dual leave-alone: tip **#1812** failed null/blank-reject fixtures stamp
  `completed_at` so tip #1812's exact `error_summary` message is not shadowed
  by the alphabetically earlier completed_at trigger
- tip sibling leave-alones already stamp `completed_at` on success fixtures
- leave running alone

## Verification

- focused suite (assertion call sites from source)
- `npm test`
- `npm run typecheck` / `design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

**Supersedes #1664 / #1329** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
