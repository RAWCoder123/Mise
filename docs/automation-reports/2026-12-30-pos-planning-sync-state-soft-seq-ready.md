# Soft-seq ready-cut: POS planning sync state

- Date: 2026-12-30 23:00Z
- Alone-OK / main tip superseded: **#1461** (also supersedes drafts **#1246** / **#185** / **#132**)
- Soft-seq branch: `cursor/mise-pos-planning-sync-state-soft-seq-ready`
- Stacked on tip **#1942** `@ 1b6979f0` (Ask Mise readiness soft-seq)

## Behavior

Square sales can still commit when `refresh_signals` fails. This cut records a
durable planning freshness marker on `pos_integrations`, binds recorder writes
to the sales authority generation, fails closed when persistence fails, keeps
connected POS incomplete on Today while planning is stale, and surfaces the
stale state in POS settings (EN / ES / zh-Hans). Successful operational signal
commits clear restaurant planning stale state.

## Soft contested

- Keep tip Square non-itemized / cash-refund attention (`recordNonItemizedRefundAttention`,
  POS refund notice, sync result refund diagnostics) with invent planning sync
  status on the same sync path and POS settings surface.
- Keep tip Ask Mise readiness grounding fixtures while adding invent
  `planning_sync_*` fields to the tip `PosIntegration` fixture.
- Keep tip Home/Orders / Today / Ask Mise readiness stack; invent adds planning
  freshness attention only.

## Soft additive

Tip Ask Mise readiness, Today readiness, Home/Orders readiness, commit-signals
readiness, recommend-generation gate, approve readiness, pilot-readiness RPC,
verification-gate, cupful-alias, MISE-005D, dependency-audit stack.

## Migration remap

- Invent `20260826140000` / tip-main `20261111000000` →
  `20261211820000_pos_planning_sync_state.sql` past tip commit-signals gate
  `20261211810000`.
- Retargeted the static migration pin in `tests/posPlanningSync.test.ts`.

## Verification

- Invent `assert.*` call sites from source in `tests/posPlanningSync.test.ts`: **43**
- Focused invent + tip soft-contested Ask Mise / Today / presentation: **24/24**
- `npm test`: **1878** total / **1878** pass / **0** fail / **0** cancelled
  (tip #1942 recorded 1872; +6 dedicated planning-sync tests)
- `npm run typecheck` + `security:static` + `security:backend` + `design:static`
  passed

## Merge notes

- Supersedes **#1461/#1246/#185/#132** (close those when this merges; do not also
  merge them)
- Suggested order: … → **#1942** → this PR
- Also fixed invent harden typo `}    } catch` in `sync-pos-sales` during soft
  contested recon so the Edge function parses.
