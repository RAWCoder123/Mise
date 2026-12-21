# Ready cut: outreach enrollment approved_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-enrollment-approved-at-evidence-ready`  
Ready re-cut of draft **#1338**

## Gap

`public.outreach_enrollments.approved_at` is nullable so queued /
awaiting_review / processing / replied / suppressed /
attention_required rows can omit approval time. Soft table constraints
do not require `approved_at` when `status` is `ready`, `contacted`, or
`completed`. Tips #1333 / #1334 close null `last_sent_at` on contacted /
completed INSERT only. Hosted lead approval stamps `approved_at` on
UPDATE while status is still queued, but direct / service_role inserts can
still mint send-pipeline statuses with null `approved_at`. Authenticated
client DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachEnrollmentApprovedAtEvidence`
  (`missing_approved_at`)
- Additive migration
  `20261210000000_outreach_enrollment_approved_at_evidence.sql`
  (forward-dated past `20261209230000` outreach message sending
  approved_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-approval CHECK
- Does not rewrite outreach-agent / outreach-webhook writers
- Queued / processing / replied / suppressed inserts and approval /
  send UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1338** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1667. Soft contested merge:

- stamp `last_sent_at` on contacted / completed null-reject fixtures so
  this tip coexists with draft **#1333** / **#1334**;
- those tips' contacted / completed success fixtures and sibling ready
  fixtures that omit `approved_at` need the approval timestamp once this
  lands.

Leave replied / interested / not_interested alone — webhook can reply
from queued without a prior approval stamp. Enrollment writers INSERT
queued and stamp approval time on UPDATE.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1338**.

Deploy the additive migration before hosted use.
