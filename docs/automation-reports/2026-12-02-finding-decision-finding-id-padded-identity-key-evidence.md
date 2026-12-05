# Finding decision finding_id padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-finding-decision-finding-id-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1422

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

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision client/idempotency
#1385/#1505, activity-event #1386/#1506, mise-action #1387/#1504, and
activity trigger_type #1423/#1510. Soft additive with finding_id locale/shape
pin #442.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`findingDecisionFindingIdPaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
