# Soft-seq ready cut: purchase-decision actor_user_id evidence

Date: 2026-12-29 18:00Z  
Alone-OK / main tip superseded: **#1523** (ready re-cut of **#1293**)  
Soft-seq ready PR branch: `cursor/mise-purchase-decision-actor-userid-soft-seq-ready`  
Stacked on tip **#1913** @ `dffa36dc` (`cursor/mise-pos-catalog-mapping-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `930e03a2` → `8ba563a4` + migration rename `b5b8a840`

## Gap

`public.purchase_decision_events.actor_user_id` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity while
preserving append-only business fields (`ON DELETE SET NULL` + the append-only
UPDATE escape in `private.reject_purchase_decision_event_mutation`). Hosted
`private.record_purchase_decision_base_event` and
`private.record_purchase_decision_compensation` stamp `auth.uid()`, but any
insert path that reaches the table can still mint an unattributable approve,
dismiss, undo, or exclusion learning row with `actor_user_id` null.

This tip fails closed at the database boundary for every INSERT when
`actor_user_id` is null. Account-deletion anonymization UPDATEs remain allowed —
there is intentionally no `NOT NULL` CHECK. Soft CHECKs, FKs, grants/revokes,
tenant isolation, RLS, and append-only behavior stay in place. Decision writers
and the mutation escape are not rewritten. History is never rewritten.

## Soft-seq recon

- Cherry-pick of `930e03a2` onto tip **#1913** applied cleanly (no conflicts).
- Migration `20261126210000` →
  `20261211600000_purchase_decision_actor_userid_evidence.sql`
  past tip POS catalog mapping padded `20261211590000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites that INSERT into
  `purchase_decision_events` already stamp a non-null `actor_user_id`
  (purchase decision memory, purchase decision padded identity, purchase
  approval authority fixtures). No tip fixture relies on null-actor inserts.
- Function/trigger names do not collide with tip stack (distinct from
  `purchase_decision_padded_identity_key_evidence` and inventory
  `actor_userid` evidence).
- Soft additive with purchase-decision padded identity tip already on the tip
  stack (#1871 lineage) and inventory actor_user_id evidence (#1863 lineage).

## Alone-OK

Orthogonal to tip stack through #1913 (POS catalog mapping padded / POS sale
provider_* padded / POS sale source_record_id padded / supplier order
provider_message_id padded / and earlier padded identity stack). Sibling
finding-decision / audit-log actor tips (#1524/#1525) remain orthogonal.
Does not touch contested receive (#670/#1108–#1109) or approval pairing
(#1365/#1366).

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **8**; `plan(8)` matches.
- Dedicated: `tests/purchaseDecisionActorUserIdEvidence.test.ts` **4/4**.
- Related: `tests/purchaseDecision*.test.ts` **27/27**.
- `npm test`: **1746** total / **1746** pass / **0** fail / **0** cancelled
  (tip #1913 recorded 1742/1742/0/0; +4 dedicated).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=8 remains for hosted proof.

## Suggested merge order

… → **#1913** → this PR (close #1523/#1293 when it merges; do not also merge
#1523; this already includes #1913…#1690).
