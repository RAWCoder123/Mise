# Soft-seq ready: waste risk probability (2026-12-11)

Date: 2026-12-11
Draft tip: #1127 (`cursor/mise-waste-risk-probability-main`)
Alone-OK ready: #1601 (`cursor/mise-waste-risk-probability-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-waste-risk-probability-soft-seq-ready`
Soft-seq base: #1706 (`cursor/mise-waste-record-deeplink-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1127** onto tip **#1706**. Inventory predictions
already carried coverage and forecast confidence; this tip adds a deterministic
0–1 `wasteRiskProbability` from projected coverage versus the existing eight-day
“unusually high stock” holding window, surfaces it on Inventory detail in
EN / ES / zh-Hans, and keeps contaminated / no-demand projections null.

## Soft-seq recon against tip #1706

- Keep tip prediction facts: baseline daily usage, expected near-term usage,
  suggested order quantity fact, demand intensity, mapped today usage, history
  sample days, and forecast confidence.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Append waste-risk fact + explanation after forecast confidence.
- Catalog merges tip fact keys with waste-risk EN / ES / zh-Hans copy.
- Fixture predictions retain tip fields and set `wasteRiskProbability: null`
  where overstock risk is not under test.

## Out of scope

- No migration
- Shelf-life days (#1117 / #1597)
- Receipt expiration dating (#1237 / #1539)
- Contested receive #670 / #1108–#1109
- Home `recommendationConfidence` reuse

## Verification

- `npm run typecheck`
- `npm test` — 769 pass / 0 fail / 7 cancelled (inherited harness timeouts)
- `npm run security:static`
- `npm run security:backend`

## Notes

- **Supersedes alone-OK ready #1601** and draft **#1127** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1706…#1690 tip stack; prefer merge after #1706.
