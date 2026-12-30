# Soft-seq: inventory count-session workflow time evidence (actor⇒time)

Date: 2026-12-30 03:00Z  
Branch: `cursor/mise-count-session-workflow-time-soft-seq-ready`  
Stacked on tip: **#1922** @ `48ac84c7`  
Alone-OK / main tip superseded: **#1532** (ready re-cut of **#1368**)

## Change

Fail closed when `inventory_count_sessions` INSERTs stamp `submitted_by` /
`approved_by` / `cancelled_by` without the matching workflow timestamp, while
leaving null-actor inserts and anonymization UPDATEs allowed.

- Domain: `missing_submitted_at` / `missing_approved_at` / `missing_cancelled_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exceptions:
  - `Inventory count session submit time is required`
  - `Inventory count session approval time is required`
  - `Inventory count session cancel time is required`
- Migration `20261129250000` → `20261211690000` past tip ingredient substitution
  verified time-actor `20261211680000`
- Cherry-pick of `e81fd2ee` clean as feature `37b4c214`; soft contested: none
- Soft additive with count-session status tips already on tip
  (`20261210840000` workflow-actor / `20261210850000` started_by /
  `20261210610000` approved-submitter / `20261210620000` approved-submit-time)
- Companion time⇒actor tip **#1533** / **#1372** not on tip (when it lands,
  leave-alone soft-nulls that allow time without actor need updating)
- Soft-seq rename commit `78f1d8f9`

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `inventoryCountSessionWorkflowTimeEvidence` suite **4/4**
- Related `inventoryCountSession*` **20/20** (workflow-time 4 + workflow-actor 4 + approved-submit-time 4 + approved-submitter 4 + started-by 4)
- `npm test` **1782** total / **1782** pass / **0** fail / **0** cancelled (tip #1922 recorded 1778/1778/0/0; +4 dedicated)
- `npm run typecheck`: passed
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1922** → this PR.  
Supersedes **#1532/#1368** — close those when this merges; do not also merge #1532.
