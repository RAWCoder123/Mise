# Mise action padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-action-padded-identity-key-evidence-main`

## Gap

`public.mise_actions.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers typically stamp
unpadded `format(...)` keys such as `send_supplier_order:<uuid>`, but every
other insert path (service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
unpadded hosted row. Replay then conflicts with the hosted store.

## Change

- Domain: `invalid_idempotency_key_shape` via
  `validateMiseActionIdempotencyKeyEvidence`
- `createPreparedAction` rejects padded explicit keys before storing them;
  blank/whitespace-only still raise the existing missing-key error
- Additive BEFORE INSERT trigger
  `private.enforce_mise_action_padded_identity_key_evidence` requiring
  `idempotency_key = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept + stored value + reason, padded twin rejected by shape,
  only one trimmed identity remains)

## Alone-OK

Orthogonal to inventory padded identity #1382, restaurant-task padded identity
#1383, supplier-delivery padded identity #1384, finding-decision padded
identity #1385, activity-event padded identity #1386, and soft-null actor/time
tips #1263–#1381. Does not rewrite `decide_mise_action`,
`service_record_mise_action_failure`, or supplier-order triggers that insert
`mise_actions`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch on `createPreparedAction` that previously trimmed explicit identity keys
(now fail-closed when padded).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 13/13 passed
  (`miseActionPaddedIdentityKeyEvidence` + `miseActions`)
- `npm test` — 691 pass-set / 684 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
