# Ready cut: Gmail OAuth claimed_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-gmail-oauth-claimed-at-evidence-ready`  
Ready re-cut of draft **#1330**

## Gap

`private.gmail_oauth_flows.claimed_at` is nullable so open flows and
pre-claim failures can omit claim time. Soft table constraints only forbid
completed and failed together; they do not require `claimed_at` when
`completed_at` is set. Hosted `service_complete_gmail_oauth` requires an
already-claimed flow on UPDATE, but direct / SECURITY DEFINER inserts can
still mint a completed OAuth flow that was never claimed. Hosted
`service_fail_gmail_oauth` may fail unclaimed flows and remains allowed.
Client and service_role DML are already revoked.

## Change

- Domain helper `validateGmailOauthClaimedAtEvidence`
  (`missing_claimed_at`)
- Additive migration
  `20261209120000_gmail_oauth_claimed_at_evidence.sql`
  (forward-dated past `20261209110000` Gmail OAuth failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  completed-implies-claimed CHECK
- Does not rewrite Gmail OAuth begin / claim / complete / fail writers
- Open / failed inserts and claim / complete UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1330** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1655 / ready cuts of Gmail OAuth failure
evidence (#1325 / #1655) and Square OAuth failure evidence (#1324 / #1654).
Begin writers INSERT open flows without `claimed_at` / `completed_at` — no
soft-seq fixture stamps required on main. Soft contested merge with #1655's
"completed_at without failure evidence" fixture, which currently omits
`claimed_at` — landing order must stamp `claimed_at` on that assertion.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1330**.

Deploy the additive migration before hosted use.
