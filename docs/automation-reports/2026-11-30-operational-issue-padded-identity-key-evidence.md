# Operational issue padded identity key evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/operational-issue-padded-identity-key-evidence-main`

## Gap

`public.operational_issues.dedupe_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers already mint
unpadded keys such as `format('inventory-risk:%s', inventory_item_id)`, but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, dedupe_key)` invents a parallel identity beside the trimmed
hosted row. Replay then conflicts with the hosted store.

## Change

- Domain: `invalid_dedupe_key_shape` via
  `validateOperationalIssueDedupeKeyEvidence`
- Domain assert helper rejects padded keys (blank still missing-key)
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring `dedupe_key = btrim(...)`
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed direct accept + stored value + title, padded twin rejected by shape,
  only one trimmed identity remains)

## Alone-OK

Orthogonal to restaurant-memory padded identity #1390, supplier-confirmation
padded identity #1389, action-outcome #1388, mise-action #1387, inventory
#1382, restaurant-task #1383, supplier-delivery #1384, finding-decision #1385,
activity-event #1386, and soft-null actor/time tips #1263–#1381. Does not
rewrite the purchase_recommendations sync trigger that inserts
`operational_issues`.

Soft contested merge: none expected with length-only bounds. Soft additive with
#456 (ASCII COLLATE C pin on the same column) — this tip adds an unpadded CHECK
+ BEFORE INSERT guard and does not replace the length CHECK or charset pin.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
  (`operationalIssuePaddedIdentityKeyEvidence`)
- `npm test` — 690 pass-set / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment; pgTAP plan=8
  committed from assertion call sites
