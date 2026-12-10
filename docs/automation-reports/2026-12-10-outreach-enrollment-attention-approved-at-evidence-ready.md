# Ready PR: outreach enrollment attention_required approved_at evidence

- Date: 2026-12-10 07:00Z cron
- Ready-cut of draft **#1358**
- Branch: `cursor/mise-outreach-enrollment-attention-approved-at-evidence-ready`
- Migration: `20261210070000_outreach_enrollment_attention_approved_at_evidence.sql`
- Baseline: `origin/main` @ `78da7376`

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / replied / suppressed enrollments. Soft constraints do not
require `approved_at` when `status` is `attention_required`. Tip #1338 / #1668
close null `approved_at` on ready / contacted / completed INSERT only; tip
#1340 / #1671 close null `approved_at` on processing INSERT only. Direct /
service_role inserts can mint `attention_required` with `approved_at` null.
Hosted attention transitions are UPDATE-only from `processing` (agent) or
`contacted` / `completed` (webhook) paths that already carried approval time.

## Change

- Domain: `validateOutreachEnrollmentAttentionApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Soft-seq

Alone-OK on main vs tip stacks through #1674. Soft contested merge:

- stamp `approved_at` and both claim fields on sibling processing fixture for
  #1671 / #1672 / #1673 coexistence
- stamp `approved_at` on sibling ready fixture for #1668 coexistence
- stamp claim fields on the processing UPDATE seed for #1672 / #1673
- leave queued alone
- leave awaiting_review / replied / interested / not_interested / suppressed alone

Hosted writers INSERT queued and stamp approval time on UPDATE.

## Verification

- `npm run typecheck` — passed
- focused attention approved_at suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
