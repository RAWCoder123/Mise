# Soft-seq ready: outreach lead post-funnel verified_at evidence

Date: 2026-12-21 07:00Z  
Baseline tip: **#1783** `cursor/mise-outreach-message-cancelled-error-evidence-soft-seq-ready` @ `78162398`  
Branch: `cursor/mise-outreach-lead-verified-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1677** (`cursor/mise-outreach-lead-verified-at-evidence-ready`)  
Draft tip superseded: **#1348**

## Gap

`public.outreach_leads.verified_at` is nullable so new / bounced /
unsubscribed / invalid rows can omit verification time. Soft table constraints
only require `verified_at` (with `approved_at`) when `status = 'approved'`.
Hosted lead creation INSERTs `new`, then stamps verification time on UPDATE;
send and reply paths UPDATE into post-funnel statuses and preserve that
timestamp. Claim / send selection already requires `lead.verified_at is not
null`, but service_role can still mint `contacted` / `replied` / `interested` /
`not_interested` with `verified_at` null — a post-funnel claim that audit
analysis cannot place back onto a verified contact.

## Soft-seq recon

Cherry-picked `3b39c417` onto tip `#1783` with clean auto-merge (zero tip file
overlap with cancelled error evidence and prior outreach/inventory soft-seq
tips). Migration renamed forward from `20261210090000` →
`20261210290000_outreach_lead_verified_at_evidence.sql` so it sorts after tip
`20261210280000_outreach_message_cancelled_error_evidence.sql`.

Alone soft contested fixtures already stamp coexistence evidence:

- null-reject fixtures stamp `approved_at` so sibling tip #1676 / #1347
  (post-funnel approved_at) does not shadow this tip's exact error;
- leave new / approved / bounced / unsubscribed / invalid inserts without
  `verified_at` alone;
- leave `approved_at` enforcement to sibling tip #1676 / #1347;
- tip stacks through #1783 touch outreach_messages / campaigns only, so lead
  fixtures need no message/campaign tip stamps.

## Changes

- Domain helper `validateOutreachLeadVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-verification CHECK — leaves new/bounce/unsubscribe rows and
  approval/send/reply UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachLeadVerifiedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **40**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1118 total / 1111 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1677**
- Draft **#1348**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1783** → **this PR**.

## Out of scope

- sibling outreach lead approved_at (#1676 / #1347) — next soft-seq candidate
- enrollment evidence tips (#1668–#1675)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1783 / #1782 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
