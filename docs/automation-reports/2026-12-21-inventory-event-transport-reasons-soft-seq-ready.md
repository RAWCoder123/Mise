# Inventory event transport reasons (soft-seq ready)

Soft-seq ready-cut of alone-OK **#1689** (draft **#1103**) onto tip **#1780**
(`cursor/mise-purchase-unit-operator-qty-soft-seq-ready` @ `54a99bfd`).

## What landed

- Domain: map hosted `22023` “canonical conversion is not verified” to
  `canonical_conversion_unverified` **before** the tip `canonical unit`
  matcher so conversion failures do not collapse into
  `invalid_canonical_unit`.
- Domain: `INVENTORY_EVENT_REASON_MESSAGE_KEYS` +
  `inventoryEventReasonMessageKey` for operator-facing queue copy.
- Demo: `recordInventoryEvent` returns a terminal rejection for unverified
  conversion instead of throwing (avoids permanent `network_retry` deferral).
- Inventory detail: localize known queue reason codes (EN / ES / zh-Hans) and
  surface specific flush copy for conversion and future-dated rejections while
  preserving tip waste-reason reset after ad-hoc ops.
- Tip future-dated / identity-length / waste / quantity matchers stay intact;
  this tip does not re-litigate those mappings.

## Soft-seq notes

- Cherry-pick of `7981aef0` onto tip #1780 conflicted in
  `inventoryEventTransport.ts`, `app/inventory/[id].tsx`, and
  `tests/inventoryEventTransport.test.ts`.
- Resolution kept tip’s expanded `rejectionReason` ladder and inserted only the
  conversion matcher ahead of `canonical unit`.
- UI kept tip `setWasteReason(null)` beside the alone `nextQueue` flush copy.
- No migration. Session-only tip.
- Leaves contested receive (#670 / #1108–#1109) and leave-alone approval pairing
  (#1365 / #1366) alone.

## Verification

- Assertion call sites from source (focused TS `assert.*` in
  `inventoryEventTransport.test.ts` + `inventoryEventTransportReasonsUi.test.ts`):
  **44**
- `npm run typecheck` — passed
- focused transport + UI — **10/10**
- `npm test` — 1106 total / 1099 pass / 0 fail / 7 cancelled (inherited
  `withTimeout` flakiness; unchanged by this tip)
- `npm run security:static` / `security:backend` / `design:static` — passed

## Close when merged

- Ready **#1689**
- Draft **#1103**
