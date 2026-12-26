# Soft-seq ready cut: activity resolution actor INSERT evidence

Date: 2026-12-25  
Stacked on tip **#1821** @ `46b3d440`  
Branch: `cursor/mise-activity-resolution-actor-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1645** (draft **#1300**)

## Gap

`activity_events.resolved_by` is nullable so account-deletion anonymization can
clear only the deleted operator's auth identity (`ON DELETE SET NULL` + the
append-only UPDATE escape). The existing resolution CHECK intentionally allows
`resolved_at` without `resolved_by` after that anonymization escape.

Hosted `private.append_activity_event` never writes resolution fields. Direct /
`service_role` inserts can still mint `resolved_at` with `resolved_by = null`,
leaving an unattributable resolution. Client DML is already revoked;
service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateActivityResolutionActorEvidence`
  (`missing_resolved_by`)
- Additive migration renamed
  `20261209010000` → `20261210670000_activity_resolution_actor_evidence.sql`
  past tip mise_actions executed_at evidence `20261210660000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  resolved-implies-actor CHECK (preserves account-deletion anonymization
  UPDATEs that clear `resolved_by` while keeping `resolved_at`)
- Does not rewrite `append_activity_event`
- Does not require `resolved_by` when the event is still unresolved
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `b5f68100` onto tip **#1821** was clean.

- Tip fixtures do not INSERT `activity_events` with `resolved_at` set — left
  alone
- Unresolved `append_activity_event` / activity fixtures remain valid without
  `resolved_by`
- No tip-required evidence stamping needed on this tip's fixtures
- Orthogonal to tip stacks through #1821 (mise_actions executed_at / failure /
  rollback, sales_imports failure, approved count-session submit-time /
  submitter, supplier email delivery failure, recipe confirmed-by, outreach,
  OAuth, POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **24**; pgTAP plan **11**
- focused suite — **4/4** passed (16/16 with tip mise_actions evidence siblings)
- `npm test` — **1272** total / **1265** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1645 / #1300** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
