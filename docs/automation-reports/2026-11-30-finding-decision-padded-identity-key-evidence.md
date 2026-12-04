# Finding decision padded identity key evidence

Date: 2026-12-04  
Branch: `cursor/mise-finding-decision-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1385

## Gap

`public.operational_finding_decisions.client_event_id` and `idempotency_key`
are NOT NULL with `length(trim(...))` CHECKs on current main. Hosted
`record_operational_finding_decision` already trims both identity keys before
insert, but every other insert path (service_role direct inserts, future
writers) can still stamp leading/trailing whitespace onto those columns.

Padded non-empty values pass the length CHECKs, so the unique indexes on
`(restaurant_id, client_event_id)` and `(restaurant_id, idempotency_key)`
invent a parallel identity beside the trimmed RPC row. Replay then conflicts
with the hosted trim store.

## Change

- Domain: `invalid_client_event_id_shape` /
  `invalid_idempotency_key_shape` via
  `validateFindingDecisionClientEventIdEvidence` /
  `validateFindingDecisionIdempotencyKeyEvidence`
- `normalizeOperationalFindingDecisionInput` rejects padded explicit identity
  keys before the bounded-text path
- Additive BEFORE INSERT trigger
  `private.enforce_finding_decision_padded_identity_key_evidence` requiring
  both identity keys equal `btrim(...)`
- NOT VALID CHECKs mirror the same rules without rewriting history
- pgTAP plan=10 from assertion call sites (padded client / idempotency /
  tab-padded direct rejects, RPC padded trim accept + stored values, trimmed
  direct accept + stored values)

## Alone-OK

Orthogonal to mise-action padded identity #1387, activity-event padded
identity #1386, inventory padded identity #1382, restaurant-task padded
identity #1383, supplier-delivery padded identity #1384, action-outcome
#1388/#1503, operational-issue #1391/#1499, and soft-null actor/time tips
#1263–#1381. Does not rewrite `record_operational_finding_decision`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch on finding-decision normalize that previously trimmed explicit identity
keys (now fail-closed when padded).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 15/15 passed
  (`findingDecisionPaddedIdentityKeyEvidence` + `operationalFindingDecisions`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=10 committed from
  assertion call sites
