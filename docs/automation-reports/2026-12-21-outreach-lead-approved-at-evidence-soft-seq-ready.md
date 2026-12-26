# Soft-seq ready: outreach lead post-funnel approved_at evidence

Date: 2026-12-21 08:00Z  
Baseline tip: **#1784** `cursor/mise-outreach-lead-verified-at-evidence-soft-seq-ready` @ `a98379b0`  
Branch: `cursor/mise-outreach-lead-approved-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1676** (`cursor/mise-outreach-lead-approved-at-evidence-ready`)  
Draft tip superseded: **#1347**

## Gap

`public.outreach_leads.approved_at` is nullable so new / bounced /
unsubscribed / invalid rows can omit approval time. Soft table constraints
only require `approved_at` (with `verified_at`) when `status = 'approved'`.
Hosted lead creation INSERTs `new`, then stamps approval time on UPDATE;
send and reply paths UPDATE into post-funnel statuses and preserve that
timestamp. Claim / send selection already requires `lead.approved_at is not
null`, but service_role can still mint `contacted` / `replied` / `interested` /
`not_interested` with `approved_at` null — a post-funnel claim that audit
analysis cannot place back onto an approved contact.

## Soft-seq recon

Cherry-picked `eb2d9fee` onto tip `#1784` with clean auto-merge (zero tip file
overlap with verified_at evidence and prior outreach/inventory soft-seq tips).
Migration renamed forward from `20261210080000` →
`20261210300000_outreach_lead_approved_at_evidence.sql` so it sorts after tip
`20261210290000_outreach_lead_verified_at_evidence.sql`.

Alone soft contested fixtures already stamp coexistence evidence:

- null-reject fixtures stamp `verified_at` so tip #1784 / alone-OK #1677 /
  draft #1348 (post-funnel verified_at) does not shadow this tip's exact error;
- leave new / approved / bounced / unsubscribed / invalid inserts without
  `approved_at` alone;
- leave `verified_at` enforcement to tip #1784;
- tip stacks through #1784 already include verified_at on leads plus prior
  message/campaign tips, so lead fixtures need verified_at stamps only on the
  post-funnel reject/ok paths (already present in alone-OK).

## Changes

- Domain helper `validateOutreachLeadApprovedAtEvidence`
  (`missing_approved_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-approval CHECK — leaves new/bounce/unsubscribe rows and
  approval/send/reply UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachLeadApprovedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **40**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1122 total / 1115 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1676**
- Draft **#1347**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1784** → **this PR**.

## Out of scope

- enrollment evidence tips (#1668–#1675)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1784 / #1783 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
