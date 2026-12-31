# POS integration sync_cursor padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded POS integration sync_cursor identity keys

## Gap

`public.pos_integrations.sync_cursor` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted Square sync writers stamp
`nullif(left(coalesce(p_sync_cursor, ''), 500), '')` without btrim, so a padded
provider cursor can be stored as a durable resume token that no longer
exact-equals the provider's trimmed cursor on the next sync. Edge
`sync-pos-sales` / `square-webhooks` currently forward null and do not rewrite
the cursor.

## Fix

- Domain: `invalid_sync_cursor_shape` via
  `validatePosIntegrationSyncCursorEvidence` / `assertPosIntegrationSyncCursor`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `sync_cursor is null or sync_cursor = btrim(sync_cursor)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite Square sync RPCs or Edge sync-pos-sales / square-webhooks
  writers

## Alone-OK

Orthogonal to #1382–#1407. Soft additive with sync_cursor writer locale pin
#476.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
