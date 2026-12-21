# Soft-seq ready: outreach campaign active activated_at evidence

Date: 2026-12-21 01:00Z  
Baseline tip: **#1777** `cursor/mise-outreach-message-suppressed-approved-at-evidence-soft-seq-ready` @ `072b19e0`  
Branch: `cursor/mise-outreach-campaign-activated-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1684** (`cursor/mise-outreach-campaign-activated-at-evidence-ready`)  
Draft tip superseded: **#1332**

## Gap

Soft constraints only require `approved_at` when
`outreach_campaigns.status` is `active`
(`outreach_campaign_activation_approved`). They do not require
`activated_at` when status claims active. Hosted `activateCampaign` stamps
both `approved_at` and `activated_at` on UPDATE into `active`. Create writers
INSERT `draft` then activate on UPDATE. Direct / `service_role` INSERT can
still mint an active campaign with null activation time — an "active"
campaign audit analysis cannot place in activation time.

## Soft-seq recon

Cherry-picked `0f4bd8801fe6acaf02f603d2e8a435394e83c7f1` onto tip `#1777`
with clean auto-merge (zero tip file overlap with suppressed approved_at /
provider_message_id, sent/delivered provider_message_id, bounce/complaint
provider_message_id / sent_at, ordered purchase recommendation, and
purchase-line evidence surfaces). Migration renamed forward from
`20261210160000` →
`20261210250000_outreach_campaign_activated_at_evidence.sql` so it sorts
after tip
`20261210240000_outreach_message_suppressed_approved_at_evidence.sql`. Tip
message-evidence fixtures already INSERT campaigns as `draft`, so stacking
does not break tip pgTAP leave-alone paths. Soft contested merge leaves
paused without `activated_at` under tip **#1343** / ready **#1685**
ownership and stamps `approved_at` on paused leave-alone for tip **#1349**
coexistence.

## Changes

- Domain helper `validateOutreachCampaignActivatedAtEvidence`
  (`missing_activated_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — tip stays INSERT-only and leaves draft /
  paused / completed inserts and activate UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachCampaignActivatedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1089 total / 1082 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1684**
- Draft **#1332**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1777** → **this PR**.

## Out of scope

- paused without `activated_at` (#1343 / #1685)
- active without `approved_at` (soft CHECK already)
- cancelled/failed campaign statuses beyond the existing vocabulary
- outreach message suppressed / sent / bounce evidence tips (#1777…#1773)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1777

Deploy the additive migration before hosted use.
