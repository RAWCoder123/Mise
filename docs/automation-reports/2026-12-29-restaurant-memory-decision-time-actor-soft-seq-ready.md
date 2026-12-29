# Soft-seq ready cut: restaurant memory decision time⇒actor evidence

Date: 2026-12-29 21:00Z  
Alone-OK / main tip superseded: **#1526** (ready re-cut of **#1373**)  
Soft-seq ready PR branch: `cursor/mise-restaurant-memory-decision-time-actor-soft-seq-ready`  
Stacked on tip **#1916** @ `952f1fe4` (`cursor/mise-audit-log-actor-userid-soft-seq-ready`)  
Feature commit: cherry-pick of `2802f448` → `3c9bbe91` + migration rename `07fa41ce`

## Gap

Soft status tips require `corrected_by` / `corrected_at` only when
`restaurant_memories.status` is already a manager decision. Direct INSERT can
still mint `corrected_at` without `corrected_by` — including on `active` rows.
Hosted `update_restaurant_memory` stamps actor and time together via UPDATE.

This tip fails closed at the database boundary for every INSERT when
`corrected_at` is set and `corrected_by` is null. Null-time inserts and
account-deletion anonymization UPDATEs remain allowed — there is intentionally
no time-implies-actor CHECK. Soft CHECKs, FKs, grants/revokes, tenant isolation,
and RLS stay in place. `update_restaurant_memory` is not rewritten. History is
never rewritten. Dual of status⇒actor / status⇒time tips and companion dual of
actor⇒time tip (#1369, not yet on tip).

## Soft-seq recon

- Cherry-pick of `2802f448` onto tip **#1916** applied cleanly (no conflicts).
- Migration `20261130050000` →
  `20261211630000_restaurant_memory_decision_time_actor_evidence.sql`
  past tip audit_logs actor_user_id evidence `20261211620000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip decision fixtures already stamp matching
  `corrected_by` / `corrected_at` pairs. Active null-time inserts remain
  allowed. No tip fixture relies on INSERT of `corrected_at` with null
  `corrected_by`.
- Function/trigger names do not collide with tip stack
  (`private.enforce_restaurant_memory_decision_time_actor_evidence` /
  `restaurant_memory_decision_time_actor_evidence`).
- Soft additive with restaurant-memory decision status tips (#1837/#1838),
  padded identity (#1898), and the broader actor/time attribution stack
  through #1916. Companion #1369 (actor⇒time) is not on tip; when both land,
  #1369's "time without actor remains allowed" assertion needs updating.

## Alone-OK

Orthogonal to tip stack through #1916 (audit_logs actor_user_id /
finding-decision actor_user_id / purchase-decision actor_user_id / POS catalog
mapping padded / and earlier padded identity stack). Does not touch contested
receive (#670/#1108–#1109) or approval pairing (#1365/#1366).

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **10**; `plan(10)` matches.
- Dedicated: `tests/restaurantMemoryDecisionTimeActorEvidence.test.ts` **4/4**.
- Related: `tests/restaurantMemory*.test.ts` **23/23**.
- `npm test`: **1758** total / **1758** pass / **0** fail / **0** cancelled
  (tip #1916 recorded 1754/1754/0/0; +4 dedicated).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=10 remains for hosted proof.
