import assert from "node:assert/strict";
import test from "node:test";

import {
  createInitialDemoState,
  DEMO_RESTAURANT_ID,
  rebuildInsights
} from "../services/demoData";
import { DEMO_RESTAURANT_TIME_ZONE } from "../services/demo/replaceableDemoData";
import { toDateKeyInTimeZone } from "../utils/format";

test("demo operating date fails closed on omitted, Unicode-padded, or invalid restaurant timezones", () => {
  // At 2026-10-31T22:30:00.000Z a valid Asia/Tokyo operating date is 2026-11-01.
  // Missing restaurant previously invented DEMO America/New_York → 2026-10-31.
  // Empty / invalid / em-space-padded zones previously invented UTC calendar day
  // 2026-10-31 via toDateKeyInTimeZone's catch fallback, so a Tokyo-day sale was
  // excluded from rebuildInsights sales insights.
  // Tip operating-date helpers already fail closed; this proof keeps demoTimeZone
  // (demoOperatingDate / demoCountEvidence) from inventing DEMO America/New_York
  // or reaching a UTC day on its own via omitted/padded/invalid restaurant zones.
  const when = new Date("2026-10-31T22:30:00.000Z");
  assert.equal(DEMO_RESTAURANT_TIME_ZONE, "America/New_York");
  assert.equal(toDateKeyInTimeZone(when, "Asia/Tokyo"), "2026-11-01");
  assert.equal(toDateKeyInTimeZone(when, "America/New_York"), "2026-10-31");
  assert.equal(toDateKeyInTimeZone(when, "UTC"), "2026-10-31");

  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(value?: string | number | Date) {
      if (arguments.length === 0) {
        super(when.getTime());
        return;
      }
      super(value as string | number | Date);
    }
    static now() {
      return when.getTime();
    }
  }

  function seedWithTimezone(timezone: string | null) {
    const state = createInitialDemoState("Toast", undefined, when);
    if (timezone === null) {
      state.restaurants = state.restaurants.filter(
        (restaurant) => restaurant.id !== DEMO_RESTAURANT_ID
      );
    } else {
      const restaurant = state.restaurants.find(
        (entry) => entry.id === DEMO_RESTAURANT_ID
      );
      assert.ok(restaurant);
      restaurant.timezone = timezone;
    }
    const template =
      state.posSales.find((sale) => sale.restaurant_id === DEMO_RESTAURANT_ID) ??
      state.posSales[0]!;
    state.posSales = [
      {
        ...template,
        id: "sale_tz_proof",
        restaurant_id: DEMO_RESTAURANT_ID,
        sale_date: "2026-11-01",
        item_name: "Timezone Proof Dish",
        quantity_sold: 999
      }
    ];
    for (let dayOffset = 1; dayOffset <= 7; dayOffset += 1) {
      const day = String(24 + dayOffset).padStart(2, "0");
      state.posSales.push({
        ...template,
        id: `hist_${dayOffset}`,
        restaurant_id: DEMO_RESTAURANT_ID,
        sale_date: `2026-10-${day}`,
        item_name: "Timezone Proof Dish",
        quantity_sold: 10
      });
    }
    state.insights = [];
    return state;
  }

  (globalThis as { Date: DateConstructor }).Date = FakeDate as DateConstructor;
  try {
    const tokyo = seedWithTimezone("Asia/Tokyo");
    rebuildInsights(tokyo, DEMO_RESTAURANT_ID);
    assert.ok(
      tokyo.insights.some(
        (insight) =>
          insight.insight_type === "sales" &&
          /Timezone Proof Dish/i.test(insight.title)
      ),
      "valid Tokyo operating date 2026-11-01 should see the Tokyo-day sale"
    );

    // Pre-fix baseline: missing restaurant invented DEMO America/New_York
    // and excluded the Tokyo-day sale from sales insights.
    const inventingDemoTz = seedWithTimezone(null);
    const priorTimeZone =
      inventingDemoTz.restaurants.find((restaurant) => restaurant.id === DEMO_RESTAURANT_ID)
        ?.timezone ?? DEMO_RESTAURANT_TIME_ZONE;
    assert.equal(priorTimeZone, "America/New_York");
    assert.equal(toDateKeyInTimeZone(when, priorTimeZone), "2026-10-31");

    const padded = "\u2003Asia/Tokyo\u2003";
    assert.equal(padded.trim(), "Asia/Tokyo");
    assert.throws(
      () => rebuildInsights(seedWithTimezone(padded), DEMO_RESTAURANT_ID),
      /valid restaurant timezone/i
    );
    assert.throws(
      () => rebuildInsights(seedWithTimezone("\u2003"), DEMO_RESTAURANT_ID),
      /timezone/i
    );
    assert.throws(
      () => rebuildInsights(seedWithTimezone(""), DEMO_RESTAURANT_ID),
      /timezone/i
    );
    assert.throws(
      () => rebuildInsights(seedWithTimezone(null), DEMO_RESTAURANT_ID),
      /timezone/i
    );
    assert.throws(
      () => rebuildInsights(seedWithTimezone("Not/A_Real_Zone"), DEMO_RESTAURANT_ID),
      /valid restaurant timezone/i
    );
  } finally {
    (globalThis as { Date: DateConstructor }).Date = RealDate;
  }
});
