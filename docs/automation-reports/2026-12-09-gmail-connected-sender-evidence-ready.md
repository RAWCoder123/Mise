# Ready cut: Gmail connected sender_email evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-gmail-connected-sender-evidence-ready`  
Ready re-cut of draft **#1346**

## Gap

`public.restaurant_email_connections.sender_email` is nullable so
not_connected / needs_reauth / restricted rows can omit a sender. Soft table
constraints do not require a non-empty sender when `status` is connected.
Hosted OAuth completion stamps connected together with a normalized
`sender_email`, and claim / supplier-send paths fail closed later when a
connected row has a null sender — but direct / SECURITY DEFINER inserts can
still mint `status='connected'` with null or blank `sender_email`, so Settings
and readiness UI can show connected without a verified address. Client and
service_role DML are already revoked.

## Change

- Domain helper `validateGmailConnectedSenderEvidence`
  (`missing_sender_email`)
- Additive migration
  `20261209160000_gmail_connected_sender_evidence.sql`
  (forward-dated past `20261209150000` Square OAuth failed_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  connected-implies-sender CHECK
- Does not rewrite Gmail OAuth begin / fail / complete / disconnect writers
- Non-connected inserts and connected UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1346** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1659 / ready cuts of Gmail and Square OAuth
flow evidence (`private.*_oauth_flows`). This tip guards
`public.restaurant_email_connections` only. Soft contested merge: none of
today's connected INSERT fixtures on main omit `sender_email`. Leave
not_connected / needs_reauth / restricted inserts without sender alone. Does
not invent `last_verified_at` when connected (prior scout leave-alone).

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1346**.

Deploy the additive migration before hosted use.
