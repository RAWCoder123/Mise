# Soft-seq ready cut: outreach agent run failed error_summary evidence

Date: 2026-12-25  
Soft-seq of alone-OK **#1662** / draft **#1327** onto tip **#1811** @ `a4031d31`  
Branch: `cursor/mise-outreach-agent-run-failure-evidence-soft-seq-ready`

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
  `20261210570000_outreach_agent_run_failure_evidence.sql`
  (renamed from `20261209180000` past tip #1811 sending approved_at `20261210560000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite the outreach-agent writer
- Running / completed inserts and failure UPDATEs remain allowed
- pgTAP plan=8 from assertion call sites

## Soft-seq

- Stacked on tip **#1811** @ `a4031d31`
- Cherry-pick `bca4bcc1` (clean)
- Migration renamed `20261209180000` → `20261210570000`
- Soft contested: stamp `completed_at` on failed and completed success
  fixtures for coexistence with alone-OK **#1664** / draft **#1329**; tip
  sibling leave-alones do not INSERT `failed` without `error_summary` — no
  dual leave-alone fixture flip; leave running alone

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=8 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close alone-OK **#1662** and draft **#1327**. Do not also merge those.
Suggested merge order: … → **#1811** → this PR.

Deploy the additive migration before hosted use.
