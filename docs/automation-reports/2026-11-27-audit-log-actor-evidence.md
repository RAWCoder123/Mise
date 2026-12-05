# Audit log actor INSERT evidence (2026-11-27)

Date: 2026-12-05  
Branch: `cursor/mise-audit-log-actor-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1302

## Gap

`audit_logs.actor_user_id` is nullable so account-deletion anonymization can
clear only the deleted operator's auth identity (`ON DELETE SET NULL`). Hosted
`private.service_record_edge_audit_log` already rejects a null actor, but
direct inserts (including service_role) can still mint unattributable audit
rows with `actor_user_id = null`.

## Change

- Domain: `validateAuditLogActorEvidence` → `missing_actor_user_id`
- Additive BEFORE INSERT tip only on `public.audit_logs`
- No NOT NULL / tighter CHECK (preserves anonymization UPDATEs)
- Does not rewrite `service_record_edge_audit_log`
- pgTAP plan = 8 (derived from assertion call sites)

## Alone-OK

Orthogonal to audit_logs ASCII-C / cntrl locale pins, activity user-actor tip
(#1301), inventory / purchase-line / mise-action / count-session actor tips.
Does not invent unconditional table-level NOT NULL.

## Verification

- `npm run typecheck` — passed
- focused auditLogActorEvidence suite — 4/4 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=8 committed from
  assertion call sites
