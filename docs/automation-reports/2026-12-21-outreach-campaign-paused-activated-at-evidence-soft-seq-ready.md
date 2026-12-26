# Soft-seq ready: outreach campaign paused activated_at evidence

Date: 2026-12-21 02:00Z  
Baseline tip: **#1778** `cursor/mise-outreach-campaign-activated-at-evidence-soft-seq-ready` @ `d290edaa`  
Branch: `cursor/mise-outreach-campaign-paused-activated-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1685** (`cursor/mise-outreach-campaign-paused-activated-at-evidence-ready`)  
Draft tip superseded: **#1343**

## Gap

Soft constraints only require `approved_at` when
`outreach_campaigns.status` is `active`
(`outreach_campaign_activation_approved`). They do not require
`activated_at` when status claims paused. Tip **#1778** / alone-OK **#1684** /
draft **#1332** closes null `activated_at` on active INSERT only. Hosted
`pauseCampaign` UPDATEs from active to paused and retains `activated_at`.
Create writers INSERT `draft` then activate on UPDATE before any pause.
Direct / `service_role` INSERT can still mint a paused campaign with null
activation time — a "paused" campaign that was never activated.

## Soft-seq recon

Cherry-picked `f47c4dc0a8bb28c0f60c2e517a92c1ef3149c497` onto tip `#1778`
with clean auto-merge (zero tip file overlap on the alone-OK commit). Migration
renamed forward from `20261210170000` →
`20261210260000_outreach_campaign_paused_activated_at_evidence.sql` so it
sorts after tip
`20261210250000_outreach_campaign_activated_at_evidence.sql`. Soft contested
merge stamps `activated_at` on this tip's active leave-alone for tip **#1778**
/ **#1684** coexistence, stamps `activated_at` on tip **#1778** paused
leave-alone so the stacked paused INSERT guard does not fail tip fixtures,
and keeps `approved_at` on paused leave-alone for tip **#1349** coexistence.

## Changes

- Domain helper `validateOutreachCampaignPausedActivatedAtEvidence`
  (`missing_activated_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — tip stays INSERT-only and leaves draft /
  active / completed inserts and pause / activate UPDATEs alone)
- Tip **#1778** paused leave-alone now stamps `activated_at` for stacked
  coexistence (assertion message updated; plan remains 9 from source)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachCampaignPausedActivatedAtEvidence.test.ts` +
  `tests/outreachCampaignActivatedAtEvidence.test.ts` — **8/8**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1093 total / 1086 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1685**
- Draft **#1343**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1778** → **this PR**.

## Out of scope

- active without `activated_at` (#1778 / #1684 / #1332 — already stacked)
- active without `approved_at` (soft CHECK already)
- cancelled/failed campaign statuses beyond the existing vocabulary
- outreach message suppressed / sent / bounce evidence tips (#1777…#1773)
- tip **#1349** paused `approved_at` INSERT guard (fixtures already stamp)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1778

Deploy the additive migration before hosted use.
