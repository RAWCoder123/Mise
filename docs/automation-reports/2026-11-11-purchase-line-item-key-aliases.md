# Purchase-line item-key aliases (2026-11-11; ready cut 2026-12-05)

## Summary

Managers can verify an exact `normalized_item_key` alias so a credit memo that
used different wording from the invoice can net against the invoice group
without rewriting append-only ledger text and without fuzzy matching.

Ready-cut from draft #1252 onto `origin/main` (`78da7376`) as
`cursor/mise-purchase-line-item-key-aliases-ready`. Companion note:
`docs/automation-reports/2026-12-05-purchase-line-item-key-aliases-ready.md`.

## Why

MISE-004C documents that netting groups by exact key and flags unmatched
credits when wording diverges. Invoice cost and spend views were truthful but
left those credits stranded. Exact manager-verified aliases are the fail-closed
resolution path.

## Scope

- Additive table `purchase_line_item_key_aliases` (RLS select-only for members)
- SECURITY DEFINER RPCs `alias_purchase_line_item_key` /
  `revoke_purchase_line_item_key_alias` (owner/admin/manager)
- One-hop resolution in `list_purchase_line_net_by_item`
- Demo/hosted parity, More hub UI (EN/ES/zh-Hans), export + security allowlists
- Domain/demo/migration/pgTAP tests

## Alone-OK

Complementary to #1238 browse, #1250 inventory links, #1251 manual entry,
#1257/#1568 credit attachments, and ingest guards #415/#398. Does not touch
receive/FEFO/waste/count stacks.

Activity-event allowlist includes sibling link event names so either merge order
with #1250/#1562 keeps the CHECK complete.

## Merge order

Merge after #1568 in the ready-cut product sequence (migration timestamp still
orders aliases before credit attachments). Close #1252 when this ready cut
merges.

## Verification

Assertion call sites counted from source (not from a passing run):

- `tests/purchaseLineItemKeyAliases.test.ts`: 15
- `tests/purchaseLineItemKeyAliasesDemo.test.ts`: 8
- `tests/purchaseLineItemKeyAliasesMigration.test.ts`: 34
- Focused suites: 12 `test()` blocks

See PR test plan for executed gates.
