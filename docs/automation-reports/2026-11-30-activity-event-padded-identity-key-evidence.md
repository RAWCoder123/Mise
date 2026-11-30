# Activity event padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-activity-event-padded-identity-key-evidence-main`

## Gap

`public.activity_events.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted
`private.append_activity_event` (via `public.service_append_activity_event`)
already trims the identity key before insert, but every other insert path
(service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed RPC row. Replay then conflicts with the hosted trim store.

## Change

- Domain: `invalid_idempotency_key_shape` via
  `validateActivityIdempotencyKeyEvidence`
- `activityIdempotencyKey` rejects padded explicit metadata keys before
  returning them; blank/whitespace-only still fall through to the derived key
- Additive BEFORE INSERT trigger
  `private.enforce_activity_event_padded_identity_key_evidence` requiring
  `idempotency_key = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  RPC padded trim accept + stored value, trimmed direct accept + stored value
  + title)

## Alone-OK

Orthogonal to inventory padded identity #1382, restaurant-task padded identity
#1383, supplier-delivery padded identity #1384, finding-decision padded
identity #1385, and soft-null actor/time tips #1263–#1381. Does not rewrite
`private.append_activity_event` or `public.service_append_activity_event`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch on `activityIdempotencyKey` that previously trimmed explicit identity
keys (now fail-closed when padded). Soft adjacent with #868 / #569
COLLATE/ASCII-C pins on the same column — those constrain collation/control
characters, not padding shape.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 15/15 passed
  (`activityEventPaddedIdentityKeyEvidence` + `activityEvents`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
