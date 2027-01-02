# Soft-seq ready cut: finding-decision actor_user_id evidence

Date: 2026-12-29 19:00Z  
Alone-OK / main tip superseded: **#1524** (ready re-cut of **#1294**)  
Soft-seq ready PR branch: `cursor/mise-finding-decision-actor-userid-soft-seq-ready`  
Stacked on tip **#1914** @ `7ed778c6` (`cursor/mise-purchase-decision-actor-userid-soft-seq-ready`)  
Feature commit: cherry-pick of `16ae880d` → `00229f18` + migration rename `33102940`

## Gap

`public.operational_finding_decisions.actor_user_id` is nullable so account
deletion anonymization can clear only the deleted operator's auth identity
while preserving append-only business fields (`ON DELETE SET NULL` + the
append-only UPDATE escape in
`private.reject_operational_finding_decision_mutation`). Hosted
`public.record_operational_finding_decision` stamps `auth.uid()`, but any
insert path that reaches the table can still mint an unattributable approve,
edit, or dismiss row with `actor_user_id` null — finding-feedback / Activity /
audit analysis cannot pin to an operator.

This tip fails closed at the database boundary for every INSERT when
`actor_user_id` is null. Account-deletion anonymization UPDATEs remain allowed —
there is intentionally no `NOT NULL` CHECK. Soft CHECKs, FKs, grants/revokes,
tenant isolation, RLS, and append-only behavior stay in place. Decision writers
and the mutation escape are not rewritten. History is never rewritten.

## Soft-seq recon

- Cherry-pick of `16ae880d` onto tip **#1914** applied cleanly (no conflicts).
- Migration `20261126220000` →
  `20261211610000_operational_finding_decision_actor_userid_evidence.sql`
  past tip purchase-decision actor_user_id evidence `20261211600000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites that INSERT into
  `operational_finding_decisions` already stamp a non-null `actor_user_id`
  (finding-decision padded identity, finding-decision finding_id padded,
  operational_finding_decisions fixtures). The base suite's `actor_user_id =
  null` path is an account-deletion anonymization UPDATE, which this tip
  intentionally preserves. No tip fixture relies on null-actor inserts.
- Function/trigger names do not collide with tip stack (distinct from
  finding-decision padded identity tips and purchase-decision actor_userid
  evidence).
- Soft additive with finding-decision padded identity tip already on the tip
  stack (#1879 lineage) and purchase-decision actor_user_id evidence (#1914).

## Alone-OK

Orthogonal to tip stack through #1914 (purchase-decision actor_user_id / POS
catalog mapping padded / POS sale provider_* padded / and earlier padded
identity stack). Sibling audit-log actor tip (#1525) remains orthogonal.
Does not touch contested receive (#670/#1108–#1109) or approval pairing
(#1365/#1366).

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **8**; `plan(8)` matches.
- Dedicated: `tests/operationalFindingDecisionActorUserIdEvidence.test.ts` **4/4**.
- Related: `tests/operationalFindingDecision*.test.ts` +
  `tests/findingDecision*.test.ts` **29/29**.
- `npm test`: **1750** total / **1750** pass / **0** fail / **0** cancelled
  (tip #1914 recorded 1746/1746/0/0; +4 dedicated).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=8 remains for hosted proof.

## Suggested merge order

… → **#1914** → this PR (close #1524/#1294 when it merges; do not also merge
#1524; this already includes #1914…#1690).
