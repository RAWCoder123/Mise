# Staff inventory waste soft-seq ready (2026-12-11)

- Draft tip: #214 (`cursor/mise-staff-inventory-waste` @ `5756f327`)
- Ready branch: `cursor/mise-staff-inventory-waste-soft-seq-ready`
- Soft-seq base: #1703 (`cursor/mise-count-session-source-authority-soft-seq-ready`)
- Supersedes: draft #214 (do not also merge that draft; close when this ready PR merges)

## Why

Kitchen staff observe spoilage first. On the tip stack they remained view-only for
ledger ops outside station transfers, so waste stayed under-reported. Staff need a
narrow waste write path that does not unlock receive, stockout, count, or par edits.

## Recon against tip #1703

- Migration renamed to `20261105230000_staff_inventory_waste_roles.sql` (after
  count-session `20261105220000`)
- Rebuilt `record_inventory_event` from the tip body: keep count-session RPC
  rejection, tip evidence gates, and authenticated grant; only the waste role
  gate admits `staff`
- Inventory detail defaults staff to `waste` / managers to tip `receipt` (count
  retired on detail)
- Staff waste keeps tip station put-away picker; receive/stockout stay manager+
- List tip card focuses search for staff waste discoverability
- EN/ES/zh-Hans catalog merges tip transfer copy with staff waste limited-access
- pgTAP uses relative `now()` so tip far-past lookback guards stay green
- Domain `canRecordInventoryWaste` already existed on tip from station
  attribution; tenantAccess + UI now consume it

## Verification

- `npm run typecheck`
- focused `tests/inventoryWaste.test.ts` + security pins
- `npm test`
- `npm run security:static`
- `npm run security:backend`
