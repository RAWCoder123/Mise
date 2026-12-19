# Soft-seq ready: confirmation-apply timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1574** (Fail closed confirmation delivery-date apply on
invalid restaurant timezones) onto tip **#1738**
(`cursor/mise-recipe-unlink-soft-seq-ready`).

## Defect

Tip still selected:

```sql
coalesce(nullif(trim(restaurants.timezone), ''), 'UTC')
```

and the domain helper used `timeZone.trim() || "UTC"`. A blank restaurant
timezone therefore invented a UTC calendar `delivery_date` near timezone
boundaries.

At `2026-07-20T01:00:00.000Z`:

- valid `America/New_York` → **2026-07-19**
- blank timezone via `trim() || "UTC"` → **2026-07-20** (invented)

## Recon

- Applied alone-OK commit `45d6675e` onto tip #1738.
- Tip already carried soft-seq confirmation delivery-date apply (#1727) under
  migration `20261110270000_apply_supplier_confirmation_delivery_date.sql`
  (renamed from alone-OK `20260902142000_…`); path rewritten during apply.
- Domain + migration + focused tests patched cleanly; no conflict markers.
- Assertion call sites derived from source across the three confirmation-apply
  test files: **63**.

## Supersedes

- Alone-OK **#1574** (`cursor/mise-confirmation-apply-timezone-fail-closed-ready`)
- Prefer this over merging alone-OK **#1573** / soft-seq **#1727** alone when
  both remain open — this tip already includes #1727 and adds the timezone
  fail-closed delta. Close **#1574** (and **#352** / **#1573** when still open)
  when this soft-seq PR merges.

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused confirmation-apply suite — **9/9** pass; assertion call sites from
  source: **63**
- `npm test` — 957 total / 950 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1737** → **#1738** → **this PR** (confirmation-apply timezone
fail-closed soft-seq).

## Ready PR

- **#1739** @ `313144d7` on
  `cursor/mise-confirmation-apply-timezone-fail-closed-soft-seq-ready`
  stacked on tip #1738 `@ ed8b9bd5`.
