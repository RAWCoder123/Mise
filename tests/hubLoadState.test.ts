import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../services/presentation/hubLoadState";

const HUB_CONSUMER_FILES = [
  "app/(tabs)/today.tsx",
  "app/(tabs)/inventory.tsx",
  "app/(tabs)/orders.tsx",
  "app/(tabs)/insights.tsx",
  "app/(tabs)/settings.tsx",
  "app/settings/recipes.tsx",
  "app/settings/team.tsx",
  "app/settings/suppliers.tsx",
  "app/settings/gmail.tsx",
  "app/settings/autonomy.tsx",
  "app/settings/pos.tsx",
  "app/inventory/[id].tsx",
  "app/inventory/count.tsx",
  "app/orders/[id].tsx",
  "app/more/restaurant-memory.tsx",
  "app/more/pos-depletion.tsx",
  "app/more/log-delivery.tsx",
  "app/more/purchase-line-entry.tsx",
  "app/more/purchase-line-correction.tsx",
  "app/more/create-task.tsx"
];

test("restaurant-scoped hub load state fails closed on soft-refresh errors", () => {
  assert.equal(
    resolveRestaurantScopedHubLoadState({
      restaurantId: "r1",
      loadedRestaurantId: null,
      loadError: false
    }),
    "loading"
  );
  assert.equal(
    resolveRestaurantScopedHubLoadState({
      restaurantId: "r1",
      loadedRestaurantId: "r1",
      loadError: false
    }),
    "ready"
  );
  assert.equal(
    resolveRestaurantScopedHubLoadState({
      restaurantId: "r1",
      loadedRestaurantId: "r1",
      loadError: true
    }),
    "error"
  );
  assert.equal(
    resolveRestaurantScopedHubLoadState({
      restaurantId: "r1",
      loadedRestaurantId: null,
      loadError: true
    }),
    "error"
  );
  assert.equal(
    resolveRestaurantScopedHubLoadState({
      restaurantId: null,
      loadedRestaurantId: "r1",
      loadError: false
    }),
    "ready"
  );
});

test("restaurant-scoped hub consumers use the shared fail-closed helper", () => {
  for (const path of HUB_CONSUMER_FILES) {
    const source = readFileSync(path, "utf8");
    assert.match(
      source,
      /resolveRestaurantScopedHubLoadState/,
      `${path} must use the shared hub load-state helper`
    );
    assert.match(
      source,
      /hubReady/,
      `${path} must derive hub readiness before rendering restaurant-scoped data`
    );
    assert.doesNotMatch(
      source,
      /if \(input\.loadedRestaurantId === input\.restaurantId\) return "ready";\s*if \(input\.loadError\) return "error";/,
      `${path} must not prefer prior loaded data over loadError`
    );
  }

  const helper = readFileSync("services/presentation/hubLoadState.ts", "utf8");
  assert.match(
    helper,
    /if \(input\.loadError\) return "error";\s*if \(input\.loadedRestaurantId === input\.restaurantId\) return "ready";/
  );
});

test("inventory stock browser does not claim empty matches after soft-refresh errors", () => {
  const inventory = readFileSync("app/(tabs)/inventory.tsx", "utf8");
  assert.match(inventory, /const hubUnavailable = hubLoadState === "error"/);
  assert.match(inventory, /inventory\.emptyMatches\.unavailable\.title/);
  assert.match(inventory, /inventory\.emptyMatches\.unavailable\.body/);
  assert.match(
    inventory,
    /hubUnavailable \? \([\s\S]*emptyMatches\.unavailable[\s\S]*\) : hubReady \? \([\s\S]*emptyMatches\.title/
  );
});

test("inventory count separates hub load errors from mutation errors and preserves edited drafts", () => {
  const source = readFileSync("app/inventory/count.tsx", "utf8");
  assert.match(source, /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/);
  assert.match(source, /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id/);
  assert.match(source, /loadError:\s*hubLoadError/);
  assert.match(source, /visibleDetail\s*=\s*hubReady\s*\?\s*detail\s*:\s*null/);
  assert.match(source, /approveEditable/);
  assert.match(source, /mergeInventoryCountDraftMaps/);
  assert.match(source, /seedInventoryCountDraftMaps/);
  assert.match(source, /hasSuccessfullyLoadedRef/);
  assert.match(source, /inFlightLoadRequestIdRef/);
  assert.match(source, /claimMutationReadiness/);
  assert.match(
    source,
    /\/\/ Fail closed for display\/actions, but keep local drafts and prior detail for retry\.\s*captureMiseError\(loadFailure/
  );
  assert.doesNotMatch(
    source,
    /loadError:\s*Boolean\(error\)/,
    "mutation errors must not lock the inventory count hub as a load failure"
  );
});

test("restaurant-scoped hub actions stay non-editable until the hub is ready", () => {
  assert.equal(
    presentRestaurantScopedHubActionsEditable({
      allowed: true,
      hubReady: true,
      busy: false
    }),
    true
  );
  assert.equal(
    presentRestaurantScopedHubActionsEditable({
      allowed: true,
      hubReady: false,
      busy: false
    }),
    false
  );
  assert.equal(
    presentRestaurantScopedHubActionsEditable({
      allowed: false,
      hubReady: true,
      busy: false
    }),
    false
  );
  assert.equal(
    presentRestaurantScopedHubActionsEditable({
      allowed: true,
      hubReady: true,
      busy: true
    }),
    false
  );
  assert.equal(
    presentRestaurantScopedHubActionsEditable({
      allowed: true,
      hubReady: true
    }),
    true
  );
});
