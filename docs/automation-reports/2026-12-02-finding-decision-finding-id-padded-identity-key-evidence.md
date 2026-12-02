# Finding decision finding_id padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded finding-decision finding_id identity keys

## Gap

`public.operational_finding_decisions.finding_id` is NOT NULL text bounded only
by `length(trim(...)) between 8 and 240` on current main. Leading / trailing
whitespace around an otherwise valid finding id is accepted. Hosted
`public.record_operational_finding_decision` already trims `p_finding_id`
before insert and exact-equals the trimmed value on idempotent replay
(`existing_decision.finding_id = trim(p_finding_id)`). The restaurant+finding
lookup index also stores the raw column value. Trusted direct inserts,
fixtures, and future writers can still stamp padding and invent a durable
finding identity that no longer exact-equals sibling finding ids used for
audit replay, filtering, and manager-feedback matching.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateFindingDecisionFindingIdEvidence` / `assertFindingDecisionFindingId`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `finding_id = btrim(finding_id)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `record_operational_finding_decision`
- Does not cover `client_event_id` / `idempotency_key` (owned by #1385)

## Alone-OK

Orthogonal to #1382–#1421 (including finding-decision client/idempotency
padded identity #1385). Soft additive with finding_id locale/shape pin #442.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 — passed
- `npm test` → 687 tests / 680 pass / 0 fail / 7 cancelled
  (pre-existing `cancelledByParent` timeout suite; unrelated to this tip)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
