# Outreach enrollment attention_required approved_at evidence (2026-11-29)

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / replied / suppressed enrollments. Soft constraints do not
require `approved_at` when `status` is `attention_required`. Tip #1338 closes
null `approved_at` on ready / contacted / completed INSERT only; tip #1340
closes null `approved_at` on processing INSERT only. Direct / service_role
inserts can mint `attention_required` with `approved_at` null. Hosted attention
transitions are UPDATE-only from `processing` (agent) or `contacted` /
`completed` (webhook) paths that already carried approval time. Authenticated
client DML is revoked; enrollment writers INSERT queued then stamp approval
time on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentAttentionApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1357, including outreach enrollment
ready/contacted/completed approved_at (#1338), processing approved_at (#1340),
and outreach message cancelled last_error (#1357). Soft contested merge: none
expected — sibling tips leave `attention_required` alone and do not INSERT
successful attention rows without approval time. Leave awaiting_review alone —
that status precedes lead approval. Leave replied / interested / not_interested
alone — webhook can reply from queued without a prior approval stamp. Leave
suppressed alone — bounce suppression can UPDATE queued enrollments that never
carried `approved_at`. Enrollment writer unaffected. Attention UPDATEs remain
allowed.

## Verification

- `npm run typecheck` — passed
- focused attention approved_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
