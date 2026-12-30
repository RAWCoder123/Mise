# Waste record deeplink soft-seq ready (2026-12-11)

- Draft tip: #262 (`cursor/mise-waste-record-deeplink` @ `51a4343f`)
- Ready branch: `cursor/mise-waste-record-deeplink-soft-seq-ready`
- Soft-seq base: #1705 (`cursor/mise-waste-reason-categories-soft-seq-ready`)
- Supersedes: draft #262 (do not also merge that draft; close when this ready
  PR merges)

## Why

More → Waste **Record waste** previously dumped operators on the inventory hub
count path. Operators had to re-find the item and switch to Waste—easy to log
the wrong ledger action. A ranked picker that deep-links
`/inventory/:id?operation=waste` keeps the waste workflow coherent with tip
reason categories and staff-waste gating.

## Recon against tip #1705

- Keep tip waste-reason picker, station put-away, and staff-waste-only gating
- Detail operator actions remain `receipt | waste | stockout` (count lives in
  count-session workflows); parser fails closed to `receipt`, not `count`
- `resolveInventoryOperatorAction` forces waste for staff-waste-only memberships
  even when a non-waste query param arrives
- Preserve tip top-reasons analysis UI while adding the record picker
- Catalog merges tip reason keys with EN/ES/zh-Hans picker copy

## Verification

- `npm run typecheck`
- `npm test` — 764 pass / 0 fail / 7 cancelled (inherited harness timeouts)
- `npm run security:static`
- `npm run security:backend`

## Orthogonal / do not also merge

- Draft #262 — superseded by this ready cut
- Alone-OK #1540 waste reason evidence (DB) — complementary
- Contested receive #670 / #1108–#1109
