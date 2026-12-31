# Soft-seq: inventory count-session workflow time⇒actor evidence

Date: 2026-12-30 04:00Z  
Branch: `cursor/mise-count-session-workflow-time-actor-soft-seq-ready`  
Stacked on tip: **#1923** @ `b700bf34`  
Alone-OK / main tip superseded: **#1533** (ready re-cut of **#1372**)

## Change

Fail closed when `inventory_count_sessions` INSERTs stamp `submitted_at` /
`approved_at` / `cancelled_at` without the matching workflow actor, while
leaving null-time inserts and anonymization UPDATEs allowed.

- Domain: `missing_submitted_by` / `missing_approved_by` / `missing_cancelled_by`
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor CHECK)
- Exceptions reuse #1296 / tip status evidence:
  - `Inventory count session submitter is required`
  - `Inventory count session approver is required`
  - `Inventory count session canceller is required`
- Migration `20261130040000` → `20261211700000` past tip count-session
  workflow-time evidence `20261211690000`
- Cherry-pick of `1cfb91c8` clean as feature `67f21492`
- Soft contested: none
- Soft additive with count-session status tips already on tip
  (`20261210840000` workflow-actor / `20261210850000` started_by /
  `20261210610000` approved-submitter / `20261210620000` approved-submit-time)
  and companion actor⇒time tip #1923 — attributed approved accept stamps
  `submitted_by` / `submitted_at` so tip #1816/#1817 do not shadow the accept
- Neither companion left an explicit leave-alone soft-null for the opposite
  direction; coexistence is the dual BEFORE INSERT pair only

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `inventoryCountSessionWorkflowTimeActorEvidence` suite **4/4**
- Related `inventoryCountSession*` evidence suites **24/24** (workflow-time-actor 4 + workflow-time 4 + workflow-actor 4 + approved-submitter 4 + approved-submit-time 4 + started-by 4)
- `npm test` **1786** total / **1786** pass / **0** fail / **0** cancelled (tip #1923 recorded 1782/1782/0/0; +4 dedicated)
- `npm run typecheck`: passed
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1923** → this PR.  
Supersedes **#1533/#1372** — close those when this merges; do not also merge #1533.
