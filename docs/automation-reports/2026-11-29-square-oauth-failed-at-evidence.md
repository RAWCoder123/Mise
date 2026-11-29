# Square OAuth failed_at evidence (2026-11-29)

## Gap

`private.square_oauth_flows.failed_at` is nullable for open and completed
flows. Soft constraints only forbid `completed_at` and `failed_at` together.
Tip #1324 closes null / blank `failure_code` when `failed_at` is set. Direct /
SECURITY DEFINER inserts can mint a non-empty `failure_code` with `failed_at`
null — a failure reason on a flow that still looks open to the expiry index.
Hosted `service_fail_square_oauth` stamps both fields together on UPDATE. Begin
writers INSERT open flows with both fields null.

## Change

- Domain: `validateSquareOauthFailedAtEvidence` → `missing_failed_at`
- Additive BEFORE INSERT tip only (no NOT NULL / failure_code-implies-failed_at CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1344, including Square OAuth failure-code
evidence (#1324) and claimed_at on completed (#1331). Soft contested merge:
#1324 fixtures that mint a non-empty `failure_code` without `failed_at` (none
today) would need the timestamp once this lands. Leave open / completed inserts
without `failure_code` alone. Sibling of Gmail OAuth failed_at evidence (#1344).

## Verification

- `npm run typecheck` — passed
- focused failed_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
