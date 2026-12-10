# Ready cut: outreach campaign active activated_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-campaign-activated-at-evidence-ready`  
Ready re-cut of draft **#1332**

## Gap

Soft constraints only require `approved_at` when
`outreach_campaigns.status` is `active`
(`outreach_campaign_activation_approved`). They do not require
`activated_at` when status claims active. Hosted `activateCampaign` stamps
both `approved_at` and `activated_at` on UPDATE into `active`. Create writers
INSERT `draft` then activate on UPDATE. Direct / `service_role` INSERT can
still mint an active campaign with null activation time — an "active"
campaign audit analysis cannot place in activation time.

## Change

- Domain helper `validateOutreachCampaignActivatedAtEvidence`
  (`missing_activated_at`)
- Additive migration
  `20261210160000_outreach_campaign_activated_at_evidence.sql`
  (forward-dated past `20261210150000` outreach message provider_message_id tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Preserves draft / paused / completed inserts and activate UPDATEs
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1332** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1683. Soft contested merge:

- leave paused without `activated_at` under tip **#1343** ownership
- stamp `approved_at` on paused leave-alone for coexistence with tip **#1349**
- soft CHECK already requires `approved_at` on active fail fixtures

UPDATE escapes remain allowed (INSERT-only). Once this lands, sibling
paused success fixtures that omit `activated_at` under tip #1343 remain that
tip's soft-seq concern; tip #1343 paused fixtures that omit `activated_at`
need the timestamp once #1343 lands alongside this tip.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1332**.

Deploy the additive migration before hosted use.
