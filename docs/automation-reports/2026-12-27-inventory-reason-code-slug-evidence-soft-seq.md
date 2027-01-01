# Soft-seq verification: inventory reason_code slug evidence

- Date: 2026-12-27 03:00Z
- Alone-OK / main tip superseded: **#1537** (ready re-cut of draft **#1279**)
- Soft-seq ready branch: `cursor/mise-reason-code-slug-evidence-soft-seq-ready`
- Tip base: **#1849** @ `70f79da6`
- Implementation: `4c19cec2` (cherry-pick of `c4e05bfa` with conflict resolution)
- Soft-seq fixture commit: `17339d95`

## Soft-seq resolution

- Migration: `20261126070000` → `20261210950000` past tip source-slug `20261210940000`
- Trigger: `zz_inventory_events_reason_code_slug_evidence` after tip `reject_*` /
  oversized / waste guards
- Domain: reason_code slug after tip oversized length + waste allowlist
- Transport: "reason code must be a slug" after oversized reason_code length matcher
- operator_receipt null-reason pgTAP stamps tip `metadata.supplier_id`
- Evidence-bounds accept fixtures use slug-max 64-char reason so length CHECK (80)
  and slug tip stay green; oversized proofs remain at 81

## Verification

- `npm run typecheck` — passed
- focused reason-code-slug suite — 7/7 passed
- related inventory evidence suites (slug/source/bounds/waste) — 33/33 passed
- `npm test` — 1403 total / 1403 pass / 0 fail
- `npm run security:static` / `security:backend` / `design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **48**
- pgTAP plan from source: **10**

## Supersedes

Close **#1537** / **#1279** when this soft-seq ready PR merges. Do not also merge
#1537; this branch already includes tip #1849…#1690.
