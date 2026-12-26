# Soft-seq ready cut: mise_actions executed_at evidence

Date: 2026-12-25  
Stacked on tip **#1820** @ `ba706e2e`  
Branch: `cursor/mise-actions-executed-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1646** (draft **#1304**)

## Gap

`mise_actions.executed_at` is nullable because non-executed statuses
(`prepared`, `waiting_for_approval`, `failed`, `unverified`, …) and
failure UPDATEs legitimately leave it null. Hosted writers that advance an
action to `executed` stamp `executed_at` (foundation supplier-order
acceptance coalesces `sent_at` / `now()`, and the historical backfill stamps
`coalesce(orders.sent_at, orders.created_at)` when inserting already-sent
orders as `executed`), but direct / `service_role` inserts can still mint an
`executed` action with `executed_at` null — a completed-action claim Activity /
audit analysis cannot place in time. Client DML is already revoked;
service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateMiseActionsExecutedAtEvidence`
  (`missing_executed_at`)
- Additive migration renamed
  `20261209020000` → `20261210660000_mise_actions_executed_at_evidence.sql`
  past tip mise_actions failure evidence `20261210650000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves non-executed rows and failure
  UPDATEs that leave `executed_at` null)
- Does not rewrite `decide_mise_action` or supplier-send writers
- Does not require `executed_at` for pre-execution or failed statuses
- Failure UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `827ab2dc` onto tip **#1820** was clean.

- Tip fixtures that INSERT `executed` already stamp `executed_at` (failure
  and rollback evidence suites) — left alone
- Tip fixtures INSERT `waiting_for_approval` without `executed_at` — left alone
- Soft contested: this tip's `failed` INSERT fixture now stamps tip-required
  failure evidence (`error_code` + `error_message`) so tip **#1820** does not
  shadow the executed_at-null accept path; `executed_at` stays null on that row
- Orthogonal to tip stacks through #1820 (mise_actions failure/rollback,
  sales_imports failure, approved count-session submit-time / submitter,
  supplier email delivery failure, recipe confirmed-by, outreach, OAuth,
  POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **26**; pgTAP plan **7**
- focused suite — **4/4** passed
- `npm test` — **1268** total / **1261** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1646 / #1304** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
