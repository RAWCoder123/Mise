import assert from "node:assert/strict";
import test from "node:test";

import { DEMO_RESTAURANT_ID } from "../services/demo/replaceableDemoData";
import { mutateDemoState } from "../services/localStore";
import { toDateKeyInTimeZone } from "../utils/format";

async function demoRepository() {
  const values = new Map<string, string>();
  (globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
      removeItem: (key) => {
        values.delete(key);
      },
      clear: () => {
        values.clear();
      },
      key: (index) => [...values.keys()][index] ?? null,
      get length() {
        return values.size;
      }
    }
  };
  const { createLocalDemoRepository } = await import("../services/repositories/demoRepository");
  const repository = createLocalDemoRepository();
  await repository.resetDemoData(null);
  return repository;
}

test("demo waste recording fails closed on omitted, Unicode-padded, or invalid restaurant timezones", async () => {
  // Two waste events at 2026-10-31T10:00Z and 2026-10-31T22:30Z fall on
  // Asia/Tokyo calendar days 2026-10-31 and 2026-11-01 (distinct → repeated
  // waste attention). Missing / empty / invalid / em-space-padded zones
  // previously invented UTC 2026-10-31 for both via `?? "UTC"` and
  // toDateKeyInTimeZone's catch fallback, collapsing the window and suppressing
  // the "Waste pattern needs review" attention signal. Tip operating-date
  // helpers already fail closed; this proof keeps the demo waste recording
  // path from inventing a UTC day window on its own.
  const firstEffectiveAt = "2026-10-31T10:00:00.000Z";
  const secondEffectiveAt = "2026-10-31T22:30:00.000Z";
  assert.equal(toDateKeyInTimeZone(new Date(firstEffectiveAt), "Asia/Tokyo"), "2026-10-31");
  assert.equal(toDateKeyInTimeZone(new Date(secondEffectiveAt), "Asia/Tokyo"), "2026-11-01");
  assert.equal(toDateKeyInTimeZone(new Date(secondEffectiveAt), "UTC"), "2026-10-31");

  const repository = await demoRepository();

  async function seedWithTimezone(timezone: string | null) {
    await mutateDemoState((state) => {
      const restaurant = state.restaurants.find((entry) => entry.id === DEMO_RESTAURANT_ID);
      assert.ok(restaurant);
      // Null survives repairDemoState's seed spread and still hits `?? "UTC"`.
      // Deleting the key is rewritten back to the seeded IANA identity on read.
      restaurant.timezone = timezone as string;
      // Soft-seq: invent seeds opening physical counts near "now" for pilot
      // readiness. Those later counts keep October wastes from applying to
      // projection (and therefore from emitting waste activity). Strip only
      // the seeded demo counts so this timezone proof stays on the tip path.
      state.inventoryEvents = state.inventoryEvents.filter(
        (event) => !(event.eventType === "count" && event.source === "demo_count")
      );
    });
  }

  async function verifiedItem() {
    const data = await repository.fetchRestaurantData(DEMO_RESTAURANT_ID);
    const item = data.inventoryItems.find(
      (entry) =>
        entry.canonical_unit_verification_status === "verified" &&
        entry.canonical_unit &&
        Number(entry.canonical_quantity_per_unit) > 0
    );
    assert.ok(item);
    return item;
  }

  async function recordWaste(
    item: Awaited<ReturnType<typeof verifiedItem>>,
    clientEventId: string,
    effectiveAt: string
  ) {
    return repository.recordInventoryEvent({
      restaurantId: DEMO_RESTAURANT_ID,
      inventoryItemId: item.id,
      eventType: "waste",
      quantity: 100,
      canonicalUnit: item.canonical_unit!,
      effectiveAt,
      // Soft-seq recon: tip waste-source allowlist requires operator_waste.
      source: "operator_waste",
      sourceReference: null,
      reasonCode: "spoilage",
      clientEventId,
      idempotencyKey: clientEventId,
      supersedesEventId: null,
      metadata: {}
    });
  }

  async function latestWasteActivity(itemId: string) {
    const state = await mutateDemoState((current) => current);
    const events = (state.activityEvents ?? []).filter(
      (event) =>
        event.relatedEntityId === itemId && event.activityType === "waste_analysis_completed"
    );
    return events[events.length - 1] ?? null;
  }

  await repository.resetDemoData(null);
  await seedWithTimezone("Asia/Tokyo");
  const tokyoItem = await verifiedItem();
  assert.equal((await recordWaste(tokyoItem, "waste-tokyo-1", firstEffectiveAt)).status, "accepted");
  assert.equal((await recordWaste(tokyoItem, "waste-tokyo-2", secondEffectiveAt)).status, "accepted");
  const tokyoActivity = await latestWasteActivity(tokyoItem.id);
  assert.ok(tokyoActivity);
  assert.equal(tokyoActivity.title, "Waste pattern needs review");
  assert.equal(tokyoActivity.requiresAttention, true);
  assert.equal(tokyoActivity.metadata?.repeatedRecently, true);

  // Tip fetchRestaurantData refreshes demo sales dates and fails closed on
  // invalid zones. Capture a verified item under a valid zone, then mutate the
  // restaurant timezone in place so recordInventoryEvent is the path under test.
  const padded = "\u2003Asia/Tokyo\u2003";
  assert.equal(padded.trim(), "Asia/Tokyo");
  await seedWithTimezone(padded);
  await assert.rejects(
    () => recordWaste(tokyoItem, "waste-padded-1", secondEffectiveAt),
    /valid restaurant timezone/i
  );

  await seedWithTimezone("\u2003");
  await assert.rejects(
    () => recordWaste(tokyoItem, "waste-whitespace-1", secondEffectiveAt),
    /timezone/i
  );

  await seedWithTimezone("");
  await assert.rejects(
    () => recordWaste(tokyoItem, "waste-empty-1", secondEffectiveAt),
    /timezone/i
  );

  await seedWithTimezone(null);
  await assert.rejects(
    () => recordWaste(tokyoItem, "waste-omitted-1", secondEffectiveAt),
    /timezone/i
  );

  await seedWithTimezone("Not/A_Real_Zone");
  await assert.rejects(
    () => recordWaste(tokyoItem, "waste-invalid-1", secondEffectiveAt),
    /valid restaurant timezone/i
  );
});
