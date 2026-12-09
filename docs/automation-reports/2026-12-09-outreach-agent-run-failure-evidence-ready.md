# Ready cut: outreach agent run failed error_summary evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-agent-run-failure-evidence-ready`  
Ready re-cut of draft **#1327**

## Gap

`public.outreach_agent_runs.error_summary` is nullable so running and completed
runs can omit failure text. Soft table constraints do not require
`error_summary` when `status = 'failed'`. Hosted failure transitions stamp a
bounded reason on UPDATE, but direct / service_role inserts can still mint
unexplained terminal failures. Authenticated client DML is already revoked;
service_role retains INSERT.

## Change

- Domain helper `validateOutreachAgentRunFailureEvidence`
  (`missing_error_summary`)
- Additive migration
  `20261209180000_outreach_agent_run_failure_evidence.sql`
  (forward-dated past `20261209170000` outreach message failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite the outreach-agent writer
- Running / completed inserts and failure UPDATEs remain allowed
- pgTAP plan=8 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1327** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1661, the error_summary cntrl locale pin,
and mise_actions failure evidence (#1305 / ready #1647). Sibling of outreach
message failure evidence (#1326 / ready #1661). Soft contested merge:

- stamp `completed_at` on failed and completed success fixtures for
  coexistence with draft **#1329** (`completed_at` on completed/failed).

Agent writer INSERTs `status = 'running'` without `error_summary` and stamps
failure evidence on UPDATE. No main fixture INSERTs a successful failed run
without failure text.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=8 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1327**.

Deploy the additive migration before hosted use.
