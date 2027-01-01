# Soft-seq ready-cut: Ask Mise pilot readiness grounding

- Date: 2026-12-30 22:00Z
- Alone-OK / main tip superseded: **#1466** (also supersedes draft **#149**)
- Soft-seq branch: `cursor/mise-ask-readiness-grounding-soft-seq-ready`
- Stacked on tip **#1941** `@ 5aa35840` (Today pilot readiness soft-seq)

## Behavior

Ask Mise answers readiness, recipe-mapping, and supplier-recipient questions from
authoritative `fetchPilotReadiness` only. Missing or failed readiness fails
closed so recommend/send/mapping claims are never invented. Spanish kitchen
`preparación` stays prep intent; readiness uses `listos para` / `ciclo operativo`.
Recipient-ready answers require both supplier routing and email delivery ready.

## Soft contested

- Keep tip Ask Mise purchase-line invoice evidence (`fetchPurchaseLineNetByItem` /
  `buildAskMisePurchaseEvidence` / invoice intent) with invent pilot-readiness
  load and intents.
- Keep tip invoice catalog keys and invent `ask.*.readiness|mapping|recipients`
  EN / ES / zh-Hans keys; soft-contested general steer includes invoices and
  readiness family.
- Keep tip Home/Orders / Today readiness stack; invent is Ask Mise consumption
  only. No migration.

## Soft additive

Tip Home/Orders readiness, commit-signals readiness, recommend-generation gate,
approve readiness, pilot-readiness RPC, verification-gate, cupful-alias,
MISE-005D, dependency-audit stack.

## Verification

- Invent `assert.*` call sites from source in `tests/askMise.test.ts`: **54**
- Focused invent + tip soft-contested purchase evidence: **16/16**
- `npm test`: **1872** total / **1872** pass / **0** fail / **0** cancelled
  (tip #1941 recorded 1866; +6 dedicated readiness tests)
- `npm run typecheck` + `security:static` + `security:backend` + `design:static`
  passed

## Merge notes

- Supersedes **#1466/#149** (close those when this merges; do not also merge them)
- Suggested order: … → **#1941** → this PR
- Next alone-OK after scout: **#1461** POS planning sync state (migration —
  renumber past tip)
