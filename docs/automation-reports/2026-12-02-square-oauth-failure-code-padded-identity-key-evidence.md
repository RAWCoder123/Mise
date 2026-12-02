# Square OAuth failure_code padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded Square OAuth failure_code identity keys

## Gap

`private.square_oauth_flows.failure_code` is nullable text bounded only by
`length(...) between 1 and 80` on current main. Leading / trailing whitespace
and whitespace-only values are accepted. Hosted
`private.gmail_safe_error_code` / `service_fail_square_oauth` already reject
codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot
stamp padding. Trusted direct inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable OAuth failure label that no longer
exact-equals sibling failure labels used for audit replay, filtering,
reconnect classification, and operator-facing OAuth failure diagnosis
(including exact equality against `'superseded'` when reclaiming open flows).

## Fix

- Domain: `invalid_error_code_shape` via
  `validateSquareOauthFailureCodeEvidence` / `assertSquareOauthFailureCode`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `failure_code is null or failure_code = btrim(failure_code)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `gmail_safe_error_code`, `service_fail_square_oauth`,
  `service_begin_square_oauth`, or `service_complete_square_oauth`

## Alone-OK

Orthogonal to #1382–#1420 (including gmail_oauth_flows.failure_code #1420 and
square_credentials.merchant_id #1402). Soft additive with provider
failure_code locale pin #450, square_oauth_flows.failure_code cntrl locale pin
#651, require-on-failed #1324, and require failed_at on failure-coded #1345.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test` → 687 tests / 680 pass / 0 fail / 7 cancelled
  (pre-existing `cancelledByParent` timeout suite; unrelated to this tip)
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
