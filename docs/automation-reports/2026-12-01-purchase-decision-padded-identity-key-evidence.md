# Purchase decision padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-decision-padded-identity-key-evidence-main`

## Gap

`public.purchase_decision_events.source_event_key` is NOT NULL with a
`length(source_event_key) between 8 and 200` CHECK on current main. Hosted
writers already mint unpadded keys such as
`'audit_log:' || source_audit_log_id::text`, but every other insert path
(trusted direct inserts, future writers, compensation callers that pass an
explicit key) can still stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, source_event_key)` invents a parallel identity beside the
unpadded hosted row. Replay then conflicts with the hosted store.

## Change

- Domain: `invalid_source_event_key_shape` via
  `validatePurchaseDecisionSourceEventKeyEvidence`
- Domain assert helper rejects padded keys (blank still missing-key)
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `source_event_key = btrim(...)`
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept + stored value + decision_type, padded twin rejected by
  shape, only one trimmed identity remains)

## Alone-OK

Orthogonal to recalculation padded identity #1392, operational-issue #1391,
restaurant-memory #1390, supplier-confirmation #1389, action-outcome #1388,
mise-action #1387, activity-event #1386, finding-decision #1385,
supplier-delivery #1384, restaurant-task #1383, inventory #1382, and soft-null
actor/time tips #1263–#1381 / #1293. Does not rewrite
`private.record_purchase_decision_base_event`,
`private.record_purchase_decision_compensation`, or the public decision RPCs.

Soft contested merge: none expected with length-only bounds. Soft additive with
#451 (ASCII COLLATE C pin on the same column) — this tip adds an unpadded CHECK
+ BEFORE INSERT guard and does not replace the length CHECK or charset pin.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`purchaseDecisionPaddedIdentityKeyEvidence`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
