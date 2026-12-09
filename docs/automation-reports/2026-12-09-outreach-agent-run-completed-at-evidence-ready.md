# Ready cut: outreach agent run completed/failed completed_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-agent-run-completed-at-evidence-ready`  
Ready re-cut of draft **#1329**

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
- Additive migration
  `20261209200000_outreach_agent_run_completed_at_evidence.sql`
  (forward-dated past `20261209190000` outreach message sent_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Does not rewrite the outreach-agent writer
- Running inserts and complete / fail UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1329** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1663, including the sibling
outreach_agent_runs failure-evidence tip (#1327 / ready #1662) and
mise_actions executed_at evidence (#1304 / ready #1646). Sibling of
supplier-order sent_at (#1319 / ready #1641) and outreach-message sent_at
(#1328 / ready #1663). Soft contested merge:

- stamp `error_summary` on failed success fixtures for coexistence with
  ready **#1662** (`error_summary` on failed).

Agent writer INSERTs `status = 'running'` without `completed_at` and stamps
completion time on UPDATE. No main fixture INSERTs a successful
completed/failed run without `completed_at`.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1329**.

Deploy the additive migration before hosted use.
