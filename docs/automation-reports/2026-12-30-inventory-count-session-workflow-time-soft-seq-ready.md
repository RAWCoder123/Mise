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
- Cherry-pick of `e81fd2ee` clean; soft contested: none
- Soft additive with count-session status tips already on tip
  (`20261210840000` workflow-actor / `20261210850000` started_by /
  `20261210610000` approved-submitter / `20261210620000` approved-submit-time)
- Companion time⇒actor tip **#1533** / **#1372** not on tip (when it lands,
  leave-alone soft-nulls that allow time without actor need updating)

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `inventoryCountSessionWorkflowTimeEvidence` suite **4/4**
- Related `inventoryCountSession*` expected tip baseline +4 dedicated
- `npm test` expected tip #1922 (1778) +4 dedicated = **1782**
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1922** → this PR.  
Supersedes **#1532/#1368** — close those when this merges; do not also merge #1532.
