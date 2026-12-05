# Inventory transfer location evidence

Date: 2026-12-05  
Branch: `cursor/mise-transfer-location-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1277

## Gap

`public.record_inventory_event` accepted any `p_metadata` (including `{}`) for
`event_type = 'transfer'`. The only production transfer write path
(PR #1100 `transfer_inventory`) stamps distinct UUID
`metadata.from_storage_location_id` / `metadata.to_storage_location_id`. A
manager JWT could therefore mint `transfer` + empty / partial / `"Main"` /
same-id metadata, move on-hand under today's non-specialized projection
(additive `else` branch), raise operational Activity, and forge Activity /
history station provenance.

## Change

- Domain: reject `transfer_requires_locations` / `invalid_transfer_locations`
  unless metadata carries two distinct UUID from/to storage location ids.
- Additive BEFORE INSERT trigger
  `private.enforce_inventory_transfer_location_evidence` with the same rule,
  plus a NOT VALID CHECK that skips legacy rows.
- Transport maps hosted `22023` messages ahead of the generic evidence matcher.
- pgTAP plan=9 from assertion call sites: missing/partial/garbage/same-id
  rejects, matching accept, non-transfer unconstrained, and direct-insert
  reject.

## Alone-OK

Orthogonal to transfer-source #1269/#1553, transfer-reason #1276/#1544,
transfer quantity_moved #1278/#1549, and storage-transfer productization
#1100/#215 (this tip does not create `storage_locations` or FK-check them).
Contested merge: #1544/#1553 accept fixtures with `metadata: {}` need distinct
UUID from/to location ids once this tip lands — merge after those source/reason
tips, or update their fixtures in the same queue.

## Verification

- `npm run typecheck` — passed
- focused transfer-location suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=9 committed from assertion call sites
