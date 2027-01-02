# Soft-seq ready: reject forged Mise-attributed inventory sources

## Summary

Soft-seq ready-cut of alone-OK / main tip **#1618** (ready re-cut of draft **#1260**) onto tip **#1845** @ `481e13a8`.

Managers could call `record_inventory_event` with `source=mise*` and move on-hand while Activity looked system-authored. No production inventory writer stamps that prefix.

## Changes

- Domain `acceptInventoryEvent` rejects mise-prefixed sources (`forged_mise_attribution_source`)
- Additive BEFORE INSERT trigger rejects the same prefix when `auth.uid()` is present
- Soft-seq recreates `private.capture_inventory_event_activity_v2` from the tip storage-location body (station-transfer activity copy preserved) and only changes `actor_type` to follow `actor_user_id`
- Transport maps hosted `22023` “mise attribution” ahead of generic evidence matchers
- Migration renamed `20261125130000` → `20261210910000` past tip transfer-source `20261210900000`
- Dedicated waste forge stamps tip `reasonCode=spoilage`; unauthenticated fixture seed uses `receipt` so tip count-session source authority stays orthogonal

## Soft contested

Tip already has many companion `inventory_events` BEFORE INSERT tips — Alone-OK as an orthogonal additional trigger. Contested with sibling forge tip **#1619** (approve_count_session) after that lands without soft-seq stamps.

## Supersedes

**#1618** / draft **#1260**. Do not also merge #1618 when this soft-seq PR merges.
