# Inventory padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-inventory-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1382

## Gap

`public.inventory_events.client_event_id` and `idempotency_key` are NOT NULL with
`length(trim(...))` CHECKs on current main. Hosted `record_inventory_event`
already trims both keys before insert, but every other insert path (direct
service inserts, count-session approval, demo/outbox accept) can still stamp
leading/trailing whitespace onto the append-only ledger.

Padded non-empty values pass the length CHECKs, so the unique indexes invent a
parallel identity beside the trimmed RPC row. Outbox replay then conflicts with
the hosted trim store (`sameEventPayload` treats `"  id  "` and `"id"` as
different).

## Change

- Domain: `invalid_client_event_id_shape` /
  `invalid_idempotency_key_shape` via `validateClientEventIdEvidence` /
  `validateIdempotencyKeyEvidence`
- Additive BEFORE INSERT trigger
  `private.enforce_inventory_padded_identity_key_evidence` requiring each key
  equals `btrim(...)`
- NOT VALID CHECKs mirror the same rule without rewriting history
- Transport maps hosted `22023` messages ahead of the generic evidence matcher
- pgTAP plan=10 from assertion call sites (padded client / idem / tab-padded
  direct rejects, RPC padded trim accept + stored values, trimmed direct accept
  + stored values)

## Alone-OK

Orthogonal to restaurant-task #1383/#1508, supplier-delivery #1384/#1507,
activity-event #1386/#1506, finding-decision #1385/#1505, mise-action
#1387/#1504, source_reference shape #1282, source slug #1281, reason-code slug
#1279, actor_user_id #1280, transfer location/quantity #1277/#1278,
reason/source allowlists #1259–#1276, other-reason notes #1275, evidence length
bounds #370/#1261, ASCII-C operator-path pins, purchase-line #1238/#1250–#1258,
and soft-null actor/time tips #1263–#1381. Does not rewrite
`record_inventory_event` or `reject_inventory_event_mutation`.

Soft contested merge: none expected with length-only bounds (those reject
oversized / blank-after-trim strings; this tip rejects padded shape). Soft
touch with #1282 only on adjacent `validateEventInput` / `rejectionReason`
lines; fixtures already use trimmed identity keys.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 8/8 passed
  (`inventoryPaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=10 committed from
  assertion call sites
