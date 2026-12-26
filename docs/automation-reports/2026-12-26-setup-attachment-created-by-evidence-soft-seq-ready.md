# Soft-seq ready cut: setup_attachments created_by evidence

Date: 2026-12-26  
Stacked on tip **#1828** @ `092a1d84`  
Branch: `cursor/mise-setup-attachment-created-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1638** (draft **#1316**)

## Gap

`setup_attachments.created_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity
(`ON DELETE SET NULL`). Hosted `public.save_restaurant_setup` already
stamps `auth.uid()` into `created_by` on INSERT, but direct /
`service_role` inserts can still mint unattributable setup attachments
with `created_by = null`. Client DML is already revoked; service_role /
direct INSERT paths still reach the table.

## Change

- Domain helper `validateSetupAttachmentCreatedByEvidence`
  (`missing_created_by`)
- Additive migration renamed
  `20261208180000` → `20261210740000_setup_attachment_created_by_evidence.sql`
  past tip autonomy-rule updated_by evidence `20261210730000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `save_restaurant_setup`
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `a21cfa2e` onto tip **#1828** was clean.

- Tip `setup_attachments` INSERT fixtures in `tenant_isolation` already
  stamp `created_by` — no additional fixture stamps required
- Tip has no competing `setup_attachments` BEFORE INSERT tip
- Leave account-deletion anonymization UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1828 (autonomy-rule updated_by /
  created_by, supplier-order sent_by / sent_at, supplier delivery
  verified_by, mise_actions / activity / sales_imports / count-session /
  outreach / recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **23**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1300** total / **1293** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1638 / #1316** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
