# Ready PR: outreach lead post-funnel verified_at evidence

- Date: 2026-12-10 09:00Z cron
- Ready-cut of draft **#1348**
- Branch: `cursor/mise-outreach-lead-verified-at-evidence-ready`
- Migration: `20261210090000_outreach_lead_verified_at_evidence.sql`
- Baseline: `origin/main` @ `78da7376`

## Gap

`public.outreach_leads.verified_at` is nullable for new / bounced /
unsubscribed / invalid leads. Soft constraints only require `verified_at`
(with `approved_at`) when `status = 'approved'`. Direct / service_role inserts
can mint `contacted` / `replied` / `interested` / `not_interested` with
`verified_at` null. Hosted lead creation INSERTs `new`, then stamps
verification time on UPDATE; send and reply paths UPDATE into post-funnel
statuses and preserve that timestamp. Claim / send selection already requires
`lead.verified_at is not null`.

## Change

- Domain: `validateOutreachLeadVerifiedAtEvidence` → `missing_verified_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-verification CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Soft-seq

Alone-OK on main vs tip stacks through #1676. Soft contested merge:

- stamp `approved_at` on null-reject fixtures so sibling tip #1676 / #1347
  (post-funnel approved_at) does not shadow this tip's exact error
- leave new / approved / bounced / unsubscribed / invalid inserts without
  `verified_at` alone
- leave `approved_at` enforcement to sibling tip #1676 / #1347

Hosted writers INSERT `new` and stamp verification time on UPDATE. Approval /
send / reply UPDATEs remain allowed (INSERT-only tip).

## Verification

- `npm run typecheck` — passed
- focused verified_at suite — 4/4 passed
- `npm test` — 687 passed / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test` (inherited)
