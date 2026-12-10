# Ready cut: outreach campaign paused activated_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-campaign-paused-activated-at-evidence-ready`  
Ready re-cut of draft **#1343**

## Gap

Soft constraints only require `approved_at` when
`outreach_campaigns.status` is `active`
(`outreach_campaign_activation_approved`). They do not require
`activated_at` when status claims paused. Tip **#1684** / draft **#1332**
closes null `activated_at` on active INSERT only. Hosted `pauseCampaign`
UPDATEs from active to paused and retains `activated_at`. Create writers
INSERT `draft` then activate on UPDATE before any pause. Direct /
`service_role` INSERT can still mint a paused campaign with null activation
time — a "paused" campaign that was never activated.

## Change

- Domain helper `validateOutreachCampaignPausedActivatedAtEvidence`
  (`missing_activated_at`)
- Additive migration
  `20261210170000_outreach_campaign_paused_activated_at_evidence.sql`
  (forward-dated past `20261210160000` active activated_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Preserves draft / active / completed inserts and pause / activate UPDATEs
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1343** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1684. Soft contested merge:

- stamp `activated_at` on active leave-alone for coexistence with tip **#1684**
- paused fixtures already stamp `approved_at` for tip **#1349**
- leave draft / completed alone

UPDATE escapes remain allowed (INSERT-only). Once this lands, sibling
#1684 paused leave-alone fixtures that omit `activated_at` need the timestamp.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1343**.

Deploy the additive migration before hosted use.
