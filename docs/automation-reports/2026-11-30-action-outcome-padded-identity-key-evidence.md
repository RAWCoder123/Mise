# Action outcome padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/action-outcome-padded-identity-key-evidence-main`

## Gap

`public.action_outcomes.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers typically stamp
unpadded `format(...)` keys such as `supplier_delivery_outcome:<uuid>`, but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
unpadded hosted row. Replay then conflicts with the hosted store.

## Change

- Domain: `invalid_idempotency_key_shape` via
  `validateActionOutcomeIdempotencyKeyEvidence`
- `measureOutcome` requires an explicit idempotency key and rejects padded
  keys before storing them; blank/whitespace-only still raise a missing-key
  error
- Demo receive path stamps the hosted
  `supplier_delivery_outcome:<deliveryId>` identity shape
- Additive BEFORE INSERT trigger
  `private.enforce_action_outcome_padded_identity_key_evidence` requiring
  `idempotency_key = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept + stored value + lesson, padded twin rejected by shape,
  only one trimmed identity remains)

## Alone-OK

Orthogonal to mise-action padded identity #1387, inventory padded identity
#1382, restaurant-task padded identity #1383, supplier-delivery padded identity
#1384, finding-decision padded identity #1385, activity-event padded identity
#1386, and soft-null actor/time tips #1263–#1381. Does not rewrite
`record_supplier_delivery` or other writers that insert `action_outcomes`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch with #457 (COLLATE C pin on the same column) is additive — this tip adds
an unpadded CHECK + BEFORE INSERT guard and does not replace the length CHECK.
Soft touch on `measureOutcome` / `Outcome` which previously omitted the durable
identity key (now required and fail-closed when padded).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 18/18 passed
  (`actionOutcomePaddedIdentityKeyEvidence` + `miseActions` +
  `restaurantMemory` + `inventoryToOrderWorkflow`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
