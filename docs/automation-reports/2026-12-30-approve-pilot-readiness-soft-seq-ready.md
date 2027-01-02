# Soft-seq: Fail closed purchase approval without verified pilot readiness

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1460** (ready invent; also supersedes drafts **#712** / **#178**)
Stacked on tip: **#1935** @ `e7276cda` (`cursor/mise-pilot-recommend-readiness-rpc-gate-soft-seq-ready`)

## Problem

Recommendation approval could still reach the repository/RPC from the
application layer without revalidating `buildPilotReadiness` / `canRecommend`.
UI-only gates are not authorization. Server RPC gate **#1457** / soft-seq
**#1935** closes the database boundary; this cut closes the matching
application path and keeps the demo operating loop able to satisfy
`canRecommend`.

## Soft-seq

- Cherry-pick of `3000f4ff` (ready invent #1460) onto tip #1935
- Soft contested:
  - Keep tip `isPilotReadinessRpcBlockedError` export and tip "cannot proceed"
    shared wording for `assertPilotCanRecommend`
  - Keep tip demo `schema_version` **15** (purchase-line ledger); invent's
    physical-count + verified-canonical seeding lands without a new schema bump
  - Preserve existing verified canonical mappings across demo repair so tip
    `verifyInventoryItemCanonicalUnit` sticks; clear-and-reseed only when a
    preset rename changes the purchase unit
  - Tip stockout proofs use effectiveAt after invent's seeded opening counts
  - Tip waste-timezone proof strips `source=demo_count` rows so October wastes
    still apply to projection and emit attention activity
- Soft additive with tip pilot-readiness RPC / verification-gate / cupful-alias /
  MISE-005D stack
- No migration
- **Supersedes #1460 / #712 / #178** — close them when this merges; do not also
  merge those

## Fix

- Application `approvePurchaseRecommendation` fetches pilot readiness and
  `assertPilotCanRecommend` before the repository/RPC path
- Home/Orders surface localized readiness-blocked and unavailable approve errors
  (EN / ES / zh-Hans)
- Demo seeds opening physical-count ledger rows and verified canonical units so
  `canRecommend` matches the operating loop without inventing unknown-unit
  conversions

## Verification

- Focused invent assertions (`assert.*` call sites in
  `tests/pilotApproveReadinessGate.test.ts`): **32** across **5** tests
- Focused invent + soft-contested tip suite: **16/16**
  (`pilotApproveReadinessGate`, `stockoutNoOpGuard`,
  `supplierDeliveryCanonical`, `demoWasteRecordingTimezone`)
- Soft contested: demo canonical preserve + tip event timeline recon (above)
- `npm test` **1842** / **1842** pass / 0 fail / 0 cancelled (tip #1935 was
  1837; +5 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Suggested merge order

… → **#1935** → this PR (close #1460/#712/#178 when it merges; do not also
merge those; this already includes #1935…#1690).

Next alone-OK invent after scout: remaining open alone-OK tips in the
pilot-readiness chain (**#1459** dependency audit / **#1461**–**#1466**) and
other alone-OK invents not already soft-seq'd; avoid contested receive
#670/#1108–#1109 and leave alone approval pairing #1365/#1366; do not re-cut tip
stack through this PR / #1935 or tip-already-present evidence; do not re-cut
already-ready **#1349**; do not re-cut #1460/#712/#178 or #1457/#1935 after this
lands.
