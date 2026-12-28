# Ready PR: outreach lead post-funnel approved_at evidence

- Date: 2026-12-10 08:00Z cron
- Ready-cut of draft **#1347**
- Branch: `cursor/mise-outreach-lead-approved-at-evidence-ready`
- Migration: `20261210080000_outreach_lead_approved_at_evidence.sql`
- Baseline: `origin/main` @ `78da7376`

## Gap

`public.outreach_leads.approved_at` is nullable for new / bounced /
unsubscribed / invalid leads. Soft constraints only require `approved_at`
(with `verified_at`) when `status = 'approved'`. Direct / service_role inserts
can mint `contacted` / `replied` / `interested` / `not_interested` with
`approved_at` null. Hosted lead creation INSERTs `new`, then stamps approval
time on UPDATE; send and reply paths UPDATE into post-funnel statuses and
preserve that timestamp.

## Change

- Domain: `validateOutreachLeadApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Soft-seq

Alone-OK on main vs tip stacks through #1675. Soft contested merge:

- stamp `verified_at` on null-reject fixtures so sibling tip #1348
  (post-funnel verified_at) does not shadow this tip's exact error
- leave new / approved / bounced / unsubscribed / invalid inserts without
  `approved_at` alone
- leave `verified_at` enforcement to sibling tip #1348

Hosted writers INSERT `new` and stamp approval time on UPDATE. Approval /
send / reply UPDATEs remain allowed (INSERT-only tip).

## Verification

- `npm run typecheck` — passed
- focused approved_at suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test` (inherited)
