# Ready cut: activity resolution actor INSERT evidence

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-activity-resolution-actor-evidence-ready`  
Ready re-cut of draft **#1300**

## Gap

`activity_events.resolved_by` is nullable so account-deletion anonymization can
clear only the deleted operator's auth identity (`ON DELETE SET NULL` + the
append-only UPDATE escape). The existing resolution CHECK intentionally allows
`resolved_at` without `resolved_by` after that anonymization escape.

Hosted `private.append_activity_event` never writes resolution fields. Direct /
`service_role` inserts can still mint `resolved_at` with `resolved_by = null`,
leaving an unattributable resolution. Client DML is already revoked.

## Change

- Domain helper `validateActivityResolutionActorEvidence`
  (`missing_resolved_by`)
- Additive migration
  `20261210670000_activity_resolution_actor_evidence.sql`
  (soft-seq renamed from `20261209010000` past tip mise_actions executed_at
  evidence `20261210660000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / tighter CHECK
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `append_activity_event`
- Does not require `resolved_by` when the event is still unresolved
- pgTAP plan=11 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1300** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1322 / ready cuts through #1644, activity user-actor tip
(#1626 / #1301), activity locale/ASCII-C pins, inventory / purchase-line /
count-session / supplier-delivery / mise_actions actor tips. Soft-seq preferred
if #1626 merges first (shared `activity_events` BEFORE INSERT tip surface);
fixtures do not conflict.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=11 from assertion call sites)
- `npm test` — 687 / 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1300**.

Deploy the additive migration before hosted use.
