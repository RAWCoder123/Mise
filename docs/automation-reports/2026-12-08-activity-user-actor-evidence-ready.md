# Ready cut: activity user actor INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-activity-user-actor-evidence-ready`  
Ready re-cut of draft **#1301**

## Gap

`activity_events.actor_user_id` is nullable so mise / system / integration
actors can leave it null, and so account-deletion anonymization can clear only
the deleted operator's auth identity. Hosted `private.append_activity_event`
forwards actor fields without requiring them to agree, so direct inserts can
mint unattributable user activity.

## Change

- Domain helper `validateActivityUserActorEvidence` (`missing_actor_user_id`)
- Additive migration `20261208060000_activity_user_actor_evidence.sql`
  (forward-dated past `20261208050000` purchase-line recorded_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / user-implies-actor
  CHECK (would block account-deletion anonymization UPDATEs)
- Does not rewrite `append_activity_event`
- pgTAP plan=11 from assertion call sites

## Alone-OK

Orthogonal to activity resolution-actor tip (#1300), activity locale / ASCII-C
pins, inventory provenance #1618/#1619, purchase-line actor tips #1621–#1625,
and mise-action / count-session actor tips. Soft-sequential preferred if another
`activity_events` BEFORE INSERT tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=11 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1301**.

Deploy the additive migration before hosted use.
