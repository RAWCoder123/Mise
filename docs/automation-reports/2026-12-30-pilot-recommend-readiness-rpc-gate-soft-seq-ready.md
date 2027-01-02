# Soft-seq: Fail closed purchase RPCs without verified pilot readiness

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1457** (ready invent; also supersedes drafts **#711** / **#181**)
Stacked on tip: **#1934** @ `edd21047` (`cursor/mise-verification-gate-pgtap-withtimeout-soft-seq-ready`)

## Problem

Gap audit still marks recommendation approval UNSAFE because clients could call
`approve_purchase_recommendation` / `create_pending_purchase_recommendation`
without verified POS, physical-count, and recipe-coverage readiness. UI and
application gates remain useful UX, but they are not the authorization boundary.

## Soft-seq

- Cherry-pick of `09a741f2` (ready invent #1457) onto tip #1934
- Soft contested: none (clean auto-merge of repository + purchase-approval /
  tenant isolation fixtures)
- Soft additive with tip verification-gate / cupful-alias / MISE-005D stack
- Migration remap: `20261008120000` → `20261211800000` past tip cupful-alias
  `20261211790000`; static pin in `tests/pilotRecommendReadinessRpcGate.test.ts`
  retargeted
- Wrapper preserves tip MISE-004A / MISE-003C approve chain via rename of the
  current public entrypoint to
  `private.approve_purchase_recommendation_pre_pilot_readiness`
- **Supersedes #1457 / #711 / #181** — close them when this merges; do not also
  merge those

## Fix

- `private.evaluate_pilot_can_recommend` / `require_pilot_can_recommend` mirror
  TypeScript recommendation areas (POS, counts, recipe coverage)
- Pending approve and create-pending paths fail closed when `canRecommend` is
  false; approved replays skip the re-check
- Public wrappers derive authority from `auth.uid()` + `has_restaurant_role`
  before readiness evaluation
- Match-text identity folds with `lower(... collate "C")`
- Hosted repository maps readiness RPC failures to `PilotReadinessBlockedError`

## Verification

- pgTAP assertion call sites from source (`ok|is|lives_ok|has_function_privilege`):
  **12** (matches `plan(12)`)
- Focused `pilotRecommendReadinessRpcGate` + `pilotReadiness`: **11/11**
- Soft contested: none
- `npm test` **1837** / **1837** pass / 0 fail / 0 cancelled (tip #1934 was 1832;
  +5 dedicated readiness pins)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` this hour; fixtures and plan
  counts are source-pinned

## Suggested merge order

… → **#1934** → this PR (close #1457/#711/#181 when it merges; do not also
merge those; this already includes #1934…#1690).

Next alone-OK invent after scout: remaining open alone-OK tips in the
pilot-readiness chain (**#1459** dependency audit / **#1460**–**#1466**) and
other alone-OK invents not already soft-seq'd; avoid contested receive
#670/#1108–#1109 and leave alone approval pairing #1365/#1366; do not re-cut tip
stack through this PR / #1934 or tip-already-present evidence; do not re-cut
already-ready **#1349**; do not re-cut #1457/#711/#181 after this lands.
