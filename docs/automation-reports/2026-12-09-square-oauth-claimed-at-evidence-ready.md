# Ready cut: Square OAuth claimed_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-square-oauth-claimed-at-evidence-ready`  
Ready re-cut of draft **#1331**

## Gap

`private.square_oauth_flows.claimed_at` is nullable so open flows and
pre-claim failures can omit claim time. Soft table constraints only forbid
completed and failed together; they do not require `claimed_at` when
`completed_at` is set. Hosted `service_complete_square_oauth` requires an
already-claimed flow on UPDATE, but direct / SECURITY DEFINER inserts can
still mint a completed OAuth flow that was never claimed. Hosted
`service_fail_square_oauth` may fail unclaimed flows and remains allowed.
Client and service_role DML are already revoked.

## Change

- Domain helper `validateSquareOauthClaimedAtEvidence`
  (`missing_claimed_at`)
- Additive migration
  `20261209130000_square_oauth_claimed_at_evidence.sql`
  (forward-dated past `20261209120000` Gmail OAuth claimed_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  completed-implies-claimed CHECK
- Does not rewrite Square OAuth begin / claim / complete / fail writers
- Open / failed inserts and claim / complete UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1331** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1656 / ready cuts of Square OAuth failure
evidence (#1324 / #1654) and Gmail OAuth claim-time evidence (#1330 /
#1656). Begin writers INSERT open flows without `claimed_at` /
`completed_at` — no soft-seq fixture stamps required on main. Soft
contested merge with #1654's "completed_at without failure evidence"
fixture, which currently omits `claimed_at` — landing order must stamp
`claimed_at` on that assertion.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1331**.

Deploy the additive migration before hosted use.
