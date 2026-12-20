# Confirmation-apply timezone fail-closed (2026-12-06)

Follow-up on ready-cut #1573 (`cursor/mise-confirmation-delivery-date-apply-ready`
@ `67e01831`) before merge-queue. Close #1573 and #352 when this merges — this
branch is #1573 plus the timezone fail-closed delta.

## Defect

`apply_supplier_confirmation_delivery_date` selected:

```sql
coalesce(nullif(trim(restaurants.timezone), ''), 'UTC')
```

and the domain helper used `timeZone.trim() || "UTC"`. A blank restaurant
timezone therefore invented a UTC calendar `delivery_date` near timezone
boundaries. Unicode-padded or otherwise invalid IANA names stayed truthy
through emptiness gates and could reach conversion paths that invent a UTC day.

## Inventing proof

At `2026-07-20T01:00:00.000Z`:

- valid `America/New_York` → **2026-07-19**
- blank timezone via `trim() || "UTC"` → **2026-07-20** (invented)

## Change

- Domain: `restaurantTimeZoneForConfirmationDeliveryApply` (empty/missing →
  `Confirmation delivery apply requires a restaurant timezone.`;
  invalid/padded →
  `Confirmation delivery apply requires a valid restaurant timezone.`)
- Do not Unicode-trim into a clean IANA identity; Intl validates the raw value
- SQL: refuse blank timezone; validate raw value against
  `pg_catalog.pg_timezone_names`; never coalesce to `'UTC'`
- Leaves intentional noon-UTC formatting of stored `delivery_date` keys alone
- Leaves open timezone tips #993–#1009 and delivery-evidence presentation
  fail-closed (#1572 / #1010) alone

## Ownership

Owns confirmation delivery-date apply timezone fail-closed only (SQL RPC +
domain helper used by propose/select/demo apply). Does **not** own recording
confirmations (#336), delivery-evidence `receivedAt` formatting (#1572), or
global `toDateKeyInTimeZone` inventing (#1001).

## Alone-OK

Tightens #1573 before it invents UTC calendar days. Orthogonal to purchase-line
ready queue, FEFO (#1539), contested receive stacks, and Orders sent-lane
badges (#1571). Prefer sequential merge with #1572 when both touch Orders
detail presentation, but this PR does not change Orders detail formatting.
