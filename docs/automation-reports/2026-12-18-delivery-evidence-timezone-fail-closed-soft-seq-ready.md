# Soft-seq ready: delivery-evidence timezone fail-closed (2026-12-18 23:00Z)

Ready soft-seq cut of alone-OK **#1572** (and draft **#1010**) onto tip **#1725**.

## Stack

- Soft-seq base tip: **#1725** `cursor/mise-orders-sent-lane-delivery-badges-soft-seq-ready` @ `ce79548a`
- Ready branch: `cursor/mise-delivery-evidence-timezone-fail-closed-soft-seq-ready`
- Supersedes: alone-OK **#1572** and draft **#1010** (do not also merge those; close when this merges)

## Change

- Domain: `restaurantTimeZoneForDeliveryEvidence` validates the raw IANA restaurant timezone (empty/missing and Unicode-padded/invalid fail closed; does not Unicode-trim into a clean identity)
- Orders detail maps fail-closed errors to `—` instead of inventing a UTC calendar day near timezone boundaries
- Leaves intentional noon-UTC formatting of stored `delivery_date` keys alone

## Recon

- Cherry-pick of `311d2f0b` onto tip `#1725` auto-merged `app/orders/[id].tsx`
- No migration; no tip receipt/ledger contract changes
- Orthogonal to confirmation delivery-date apply (#1573/#352), contested receive stacks (#670/#1108–#1109)

## Verification

- Assertion call sites counted from source: **15**
- `npm run typecheck`
- focused `tests/deliveryEvidenceDate.test.ts` — 2/2
- `npm test` — 879 total / 872 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend`
- `npm run design:static`

## Paths

- `services/domain/deliveryEvidenceDate.ts`
- `app/orders/[id].tsx`
- `tests/deliveryEvidenceDate.test.ts`
- `docs/automation-reports/2026-11-01-delivery-evidence-timezone-fail-closed.md`
- `docs/automation-reports/2026-12-18-delivery-evidence-timezone-fail-closed-soft-seq-ready.md`
