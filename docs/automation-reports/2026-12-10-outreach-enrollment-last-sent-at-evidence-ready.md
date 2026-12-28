# Ready cut: outreach enrollment last_sent_at evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-enrollment-last-sent-at-evidence-ready`  
Ready re-cut of draft **#1333**

## Gap

`public.outreach_enrollments.last_sent_at` is nullable so queued / ready /
processing / suppressed / attention_required rows can omit send time. Soft
table constraints do not require `last_sent_at` when `status` is `contacted`.
Tip #1334 closes null `last_sent_at` on completed INSERT only; tip #1668 /
draft #1338 close null `approved_at` on ready/contacted/completed INSERT
only. Hosted send stamps `last_sent_at` on UPDATE into contacted, but direct /
service_role inserts can still mint `contacted` with null `last_sent_at`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Change

- Domain helper `validateOutreachEnrollmentLastSentAtEvidence`
  (`missing_last_sent_at`)
- Additive migration
  `20261210010000_outreach_enrollment_last_sent_at_evidence.sql`
  (forward-dated past `20261210000000` outreach enrollment approved_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK
- Does not rewrite outreach-agent writers
- Queued / ready / processing / completed / replied / suppressed inserts and
  send UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1333** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1668. Soft contested merge:

- stamp `approved_at` on contacted null-reject fixtures so this tip coexists
  with ready **#1668** / draft **#1338**;
- stamp `approved_at` on contacted success fixtures and sibling ready /
  completed fixtures that omit approval time once #1668 lands.

Leave queued alone. Enrollment writers INSERT queued and stamp send time on
UPDATE. Completed last_sent_at remains owned by draft **#1334**.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=9 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1333**.

Deploy the additive migration before hosted use.
