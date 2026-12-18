# Orders sent-lane delivery attention badges (ready re-cut 2026-12-05)

Ready re-cut of draft **#288** onto `origin/main` @ `78da7376`.

## Completed
- Indexed latest supplier delivery evidence per order for the Orders hub.
- Sent and History `SupplierDraftCard` rows now replace the generic Sent/Received
  badge with Partial / Discrepancy / Failed when verified receipt evidence exists.
- Attention line count copy surfaces when discrepancy lines are present.
- Sent lane tab badge shows attention count when any sent order needs review;
  otherwise shows total sent count. History lane now shows a count badge.
- EN / ES / zh-Hans catalog keys for accessibility and attention copy.
- Restaurant switch clears delivery evidence; hub actions stay fail-closed until ready.

## Workflows
- Operator can scan Sent/History lanes for partial or discrepant deliveries
  without opening each order detail.
- Badges remain grounded in `supplier_deliveries` / delivery item evidence;
  no invented status. Cross-tenant delivery rows fail closed in the domain index.

## Alone-OK
UI + read-only application/domain indexing. Orthogonal to purchase-line ready
queue (#1560–#1569), recipe unlink (#1570), FEFO (#1539), and contested receive
stacks (#670/#1108–#1109).

## Tests
- Assertion call sites counted from source: lane index tests **7** (6+1);
  Orders UI pin **14**
- `npm run typecheck`
- focused `tests/supplierReliability.test.ts` + `tests/ordersUi.test.ts`
- `npm test`
- `npm run security:static` + `security:backend`
- `npm run design:static`

## Paths
- `services/domain/supplierReliability.ts`
- `services/application/orders.ts`
- `components/SupplierDraftCard.tsx`
- `app/(tabs)/orders.tsx`
- `i18n/catalog.ts`
- `tests/supplierReliability.test.ts`
- `tests/ordersUi.test.ts`

## Notes
- Soft-seq ready cut: **#1725** candidate on tip **#1724** (see
  `docs/automation-reports/2026-12-18-orders-sent-lane-delivery-badges-soft-seq-ready.md`)
- Close #288 and alone-OK #1571 when the soft-seq ready PR merges
- Does not invent receivable lines or change receive mutation paths
