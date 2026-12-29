# Soft-seq ready cut: inventory padded identity key evidence

Date: 2026-12-27 13:00Z  
Alone-OK / main tip superseded: **#1509** (ready re-cut of draft **#1382**)  
Soft-seq ready PR branch: `cursor/mise-padded-identity-key-evidence-soft-seq-ready`  
Stacked on tip **#1859** @ `a732c239` (`cursor/mise-blank-source-reference-evidence-soft-seq-ready`)  
Feature commit: `adcade73` (cherry-pick of `ad0a4233` with tip recon)

## Gap

`public.inventory_events.client_event_id` and `idempotency_key` are NOT NULL with
`length(trim(...))` CHECKs on current main. Hosted `record_inventory_event`
already trims both keys before insert, but every other insert path (direct
service inserts, count-session approval, demo/outbox accept) can still stamp
leading/trailing whitespace onto the append-only ledger.

Padded non-empty values pass the length CHECKs, so the unique indexes invent a
parallel identity beside the trimmed RPC row. Outbox replay then conflicts with
the hosted trim store (`sameEventPayload` treats `"  id  "` and `"id"` as
different).

## Soft-seq recon

- Cherry-pick conflicts resolved in `inventoryLedger.ts` /
  `inventoryEventTransport.ts` (retained tip transfer-location + quantity_moved
  + receipt/correction/transfer/waste/stockout/usage/adjustment allowlists +
  forged-mise / approve_count_session / mismatched-operator / slug / bounds /
  supplier-delivery / correction-reason / correction-note / blank
  source_reference guards; identity-key shape after tip `missing_idempotency`
  and before tip forged-mise / length / allowlist guards; transport matchers
  after tip correction-note and ahead of tip "is too long" length matchers).
- Migration `20261130120000` → `20261211060000_inventory_padded_identity_key_evidence.sql`
  past tip blank source_reference stamp `20261211050000`.
- Soft-seq recon: no tip fixture stamps required — tip accept fixtures already
  use trimmed identity keys; hosted `record_inventory_event` still trims before
  insert. Dedicated padded fixtures remain dedicated.
- Blank / whitespace-only keys still settle `missing_idempotency` ahead of this
  shape guard; oversized trimmed length still settles `*_too_long`.

## Alone-OK

Orthogonal to blank source_reference #1517/#1859, evidence bounds #1536/#1848,
source slug #1538/#1849, correction-reason #1542/#1858, and correction-note
#1548/#1857. Leave alone other-reason-note #1275/#1543 for its own soft-seq cut.
#1541 only with UI #366.

## Verification

- `npm run typecheck` — passed
- dedicated padded identity suite — 8/8 passed
- related inventory evidence suites — 138/138 passed
- `npm test` — 1467 total / 1460 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **38**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1859** → this soft-seq PR (close #1509/#1382 when this lands; do not also
merge #1509; this already includes #1859…#1690).
