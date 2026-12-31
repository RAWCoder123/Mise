# Soft-seq ready cut: audit_logs actor_user_id evidence

Date: 2026-12-29 20:00Z  
Alone-OK / main tip superseded: **#1525** (ready re-cut of **#1302**)  
Soft-seq ready PR branch: `cursor/mise-audit-log-actor-userid-soft-seq-ready`  
Stacked on tip **#1915** @ `5e89ec1d` (`cursor/mise-finding-decision-actor-userid-soft-seq-ready`)  
Feature commit: cherry-pick of `fe0996c5` → `dda2ddbd` + migration rename `22c2876d`

## Gap

`public.audit_logs.actor_user_id` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity while preserving the audit
row's operational history (`ON DELETE SET NULL`). Hosted
`private.service_record_edge_audit_log` already rejects a null
`p_actor_user_id`, but any other INSERT that reaches the table (including
direct service_role inserts) can still mint an unattributable audit row with
`actor_user_id` null — audit browse / compliance analysis cannot pin to an
operator.

This tip fails closed at the database boundary for every INSERT when
`actor_user_id` is null. Account-deletion anonymization UPDATEs remain allowed —
there is intentionally no `NOT NULL` CHECK. Soft CHECKs, FKs, grants/revokes,
tenant isolation, and RLS stay in place. `service_record_edge_audit_log` is not
rewritten. History is never rewritten. Orthogonal to audit_logs ASCII-C / cntrl
locale pins.

## Soft-seq recon

- Cherry-pick of `fe0996c5` onto tip **#1915** applied cleanly (no conflicts).
- Migration `20261127060000` →
  `20261211620000_audit_log_actor_evidence.sql`
  past tip finding-decision actor_user_id evidence `20261211610000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites that INSERT into `audit_logs`
  (`tenant_isolation`, `durable_supplier_identity`) stamp a non-null
  `actor_user_id`. Client direct-insert probes expect failure for other
  reasons (RLS / forged actor) and already supply a non-null actor. No tip
  fixture relies on null-actor inserts.
- Function/trigger names do not collide with tip stack
  (`private.enforce_audit_log_actor_evidence` /
  `audit_log_actor_evidence`).
- Soft additive with finding-decision actor_user_id evidence (#1915) and the
  broader actor/time attribution stack.

## Alone-OK

Orthogonal to tip stack through #1915 (finding-decision actor_user_id /
purchase-decision actor_user_id / POS catalog mapping padded / POS sale
provider_* padded / and earlier padded identity stack). Does not touch
contested receive (#670/#1108–#1109) or approval pairing (#1365/#1366).

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **8**; `plan(8)` matches.
- Dedicated: `tests/auditLogActorEvidence.test.ts` **4/4**.
- Related: `tests/auditLog*.test.ts` **4/4**.
- `npm test`: **1754** total / **1754** pass / **0** fail / **0** cancelled
  (tip #1915 recorded 1750/1750/0/0; +4 dedicated).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=8 remains for hosted proof.

## Suggested merge order

… → **#1915** → this PR (close #1525/#1302 when it merges; do not also merge
#1525; this already includes #1915…#1690).
