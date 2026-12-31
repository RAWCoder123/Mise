import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function source(path: string) {
  return readFileSync(path, "utf8");
}

test("operational screens reject late requests and render only active-restaurant data", () => {
  const screens = {
    today: source("app/(tabs)/today.tsx"),
    inventory: source("app/(tabs)/inventory.tsx"),
    orders: source("app/(tabs)/orders.tsx"),
    insights: source("app/(tabs)/insights.tsx"),
    settings: source("app/(tabs)/settings.tsx"),
    recipes: source("app/settings/recipes.tsx"),
    team: source("app/settings/team.tsx"),
    suppliers: source("app/settings/suppliers.tsx"),
    gmail: source("app/settings/gmail.tsx"),
    autonomy: source("app/settings/autonomy.tsx"),
    pos: source("app/settings/pos.tsx"),
    inventoryDetail: source("app/inventory/[id].tsx"),
    inventoryCount: source("app/inventory/count.tsx"),
    orderDetail: source("app/orders/[id].tsx"),
    restaurantMemory: source("app/more/restaurant-memory.tsx"),
    posDepletion: source("app/more/pos-depletion.tsx"),
    logDelivery: source("app/more/log-delivery.tsx"),
    purchaseLineEntry: source("app/more/purchase-line-entry.tsx"),
    purchaseLineCorrection: source("app/more/purchase-line-correction.tsx"),
    createTask: source("app/more/create-task.tsx"),
    inventoryAdjust: source("app/more/inventory-adjust.tsx"),
    inventoryUsage: source("app/more/inventory-usage.tsx")
  };

  for (const [name, screen] of Object.entries(screens)) {
    assert.match(screen, /requestIdRef\s*=\s*useRef\(0\)/, `${name} needs request generations`);
    assert.match(screen, /activeRestaurantIdRef/, `${name} needs active-restaurant identity checks`);
    assert.match(
      screen,
      /requestId\s*!==\s*requestIdRef\.current\s*\|\|\s*activeRestaurantIdRef\.current\s*!==\s*restaurantId/,
      `${name} must reject late responses`
    );
    assert.match(screen, /resolveRestaurantScopedHubLoadState/, `${name} must use shared hub readiness`);
    assert.match(screen, /hubReady/, `${name} must gate restaurant-scoped data on hub readiness`);
  }

  assert.match(screens.today, /hubReady\s*\?\s*summary\s*:\s*null/);
  assert.match(screens.inventory, /hubReady\s*\?\s*outlooks\s*:\s*\[\]/);
  assert.match(screens.inventory, /hubUnavailable/);
  assert.match(screens.inventory, /hubLoadErrorRestaurantId/);
  assert.match(screens.inventory, /inventory\.emptyMatches\.unavailable\.title/);
  assert.match(screens.inventory, /hubUnavailable \? \([\s\S]*emptyMatches\.unavailable[\s\S]*\) : hubReady \?/);
  assert.match(screens.inventory, /captureMiseError\(loadFailure/);
  assert.match(screens.insights, /hubReady\s*\?\s*insights\s*:\s*\[\]/);
  assert.match(screens.insights, /hubUnavailable/);
  assert.match(screens.insights, /hubLoadErrorRestaurantId/);
  assert.match(screens.insights, /insights\.summary\.unavailable/);
  assert.match(screens.insights, /captureMiseError\(loadFailure/);
  assert.match(screens.settings, /hubReady\s*\?\s*suppliers\s*:\s*\[\]/);
  assert.match(screens.settings, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.settings, /disabled=\{!restaurantActionsEditable\}/);
  assert.match(screens.settings, /hubUnavailable/);
  assert.match(screens.settings, /hubLoadErrorRestaurantId/);
  assert.match(screens.settings, /settings\.gmail\.status\.unavailable/);
  assert.match(screens.settings, /settings\.operations\.suppliers\.unavailable/);
  assert.match(screens.settings, /actionLabel=\{message\.key === "settings\.notice\.loadError" \? t\("common\.retry"\) : undefined\}/);
  assert.match(screens.settings, /settings\.notice\.loadErrorRetryAccessibility/);
  assert.match(screens.settings, /onAction=\{message\.key === "settings\.notice\.loadError" \? \(\) => void load\(\) : undefined\}/);
  assert.match(screens.orders, /hubReady\s*\?\s*recommendations\s*:\s*\[\]/);
  assert.match(screens.orders, /hubReady\s*\?\s*orders\s*:\s*\[\]/);
  assert.match(screens.orders, /hubUnavailable/);
  assert.match(screens.orders, /hubLoadErrorRestaurantId/);
  assert.match(screens.orders, /orders\.gmail\.unavailable\.title/);
  assert.match(screens.orders, /showGmailAction/);
  assert.match(screens.orders, /captureMiseError\(loadFailure/);
  assert.match(screens.recipes, /hubReady\s*\?\s*summary\s*:\s*null/);
  assert.match(screens.recipes, /hubLoadErrorRestaurantId/);
  assert.match(screens.recipes, /hasSuccessfullyLoadedRef/);
  assert.match(screens.recipes, /mergeRecipeQuantityDrafts/);
  assert.match(screens.recipes, /Soft refresh must preserve operator-entered ingredient quantity and builder drafts/);
  assert.match(screens.recipes, /RetryNotice/);
  assert.match(screens.recipes, /captureMiseError\(loadFailure/);
  assert.match(screens.team, /hubReady\s*\?\s*members\s*:\s*\[\]/);

  assert.match(screens.suppliers, /hubReady\s*\?\s*entries\s*:\s*\[\]/);
  assert.match(screens.gmail, /hubReady\s*\?\s*connection\s*:\s*null/);
  assert.match(screens.gmail, /hubUnavailable\s*\?\s*"unavailable"/);
  assert.match(screens.gmail, /actionLabel=\{t\("common\.retry"\)\}/);
  assert.match(screens.gmail, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.gmail, /captureMiseError\(loadError/);
  assert.match(
    screens.gmail,
    /useEffect\(\(\) => \{\s*presentedRestaurantIdRef\.current = null;[^}]*setPendingGmailReturn\(null\);[^}]*\}, \[restaurant\?\.id\]\);/,
    "a restaurant switch clears the pending Gmail return"
  );
  assert.match(
    screens.gmail,
    /if \(claim\?\.value\.result === result\) \{\s*if \(claim\.retired \|\| claim\.value\.restaurantId !== restaurant\.id\) \{[\s\S]*?consumeTerminalGmailReturn\(\);\s*void load\(true\);\s*\}\s*return;/,
    "a query claimed by a retired scope must trigger only a normal status read, even after A→B→A"
  );
  assert.match(screens.gmail, /pendingGmailReturn\?\.restaurantId === restaurant\?\.id/);
  assert.match(screens.inventoryDetail, /hubReady\s*\?\s*outlook\s*:\s*null/);
  assert.match(screens.inventoryDetail, /hubLoadErrorRestaurantId/);
  assert.match(screens.inventoryDetail, /loadError:\s*hubLoadError/);
  assert.match(screens.inventoryDetail, /hasSuccessfullyLoadedRef/);
  assert.match(screens.inventoryDetail, /mergeInventoryDetailSettingsDraft/);
  assert.match(screens.inventoryDetail, /RetryNotice/);
  assert.match(screens.inventoryDetail, /captureMiseError\(loadFailure/);
  assert.match(screens.inventoryCount, /hubReady\s*\?\s*detail\s*:\s*null/);
  assert.match(screens.inventoryCount, /hubLoadErrorRestaurantId/);
  assert.match(screens.inventoryCount, /loadError:\s*hubLoadError/);
  assert.match(screens.inventoryCount, /approveEditable/);
  assert.match(screens.inventoryCount, /mergeInventoryCountDraftMaps/);
  assert.match(screens.inventoryCount, /inFlightLoadRequestIdRef/);
  assert.match(screens.inventoryCount, /captureMiseError\(loadFailure/);
  assert.match(screens.orderDetail, /hubReady\s*\?\s*order\s*:\s*null/);
  assert.match(screens.autonomy, /hubReady\s*\?\s*rules\s*:\s*\[\]/);
  assert.match(screens.autonomy, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.restaurantMemory, /hubReady\s*\?\s*memories\s*:\s*\[\]/);
  assert.match(screens.posDepletion, /hubReady\s*\?\s*diagnostics\s*:\s*null/);
  assert.match(screens.logDelivery, /hubReady\s*\?\s*items\s*:\s*\[\]/);
  assert.match(screens.logDelivery, /hubReady\s*\?\s*history\s*:\s*\[\]/);
  assert.match(screens.purchaseLineEntry, /hubReady\s*\?\s*suppliers\s*:\s*\[\]/);
  assert.match(screens.purchaseLineEntry, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.purchaseLineCorrection, /hubReady\s*\?\s*history\s*:\s*\[\]/);
  assert.match(screens.purchaseLineCorrection, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.pos, /hubPresentationReady\s*\?\s*integration\s*:\s*null/);
  assert.match(screens.pos, /hubUnavailable/);
  assert.match(screens.pos, /pos\.hero\.unavailable/);
  assert.match(screens.pos, /actionLabel=\{t\("common\.retry"\)\}/);
  assert.match(screens.pos, /captureMiseError\(loadError/);
  assert.match(screens.pos, /visibleIntegration/);
  assert.match(screens.pos, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.createTask, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.inventoryAdjust, /hubReady\s*\?\s*items\s*:\s*\[\]/);
  assert.match(screens.inventoryAdjust, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.inventoryUsage, /hubReady\s*\?\s*items\s*:\s*\[\]/);
  assert.match(screens.inventoryUsage, /presentRestaurantScopedHubActionsEditable/);
  assert.match(screens.settings, /!restaurantActionsEditable/);
  assert.match(
    source("services/presentation/hubLoadState.ts"),
    /if \(input\.loadError\) return "error";\s*if \(input\.loadedRestaurantId === input\.restaurantId\) return "ready";/
  );
});


test("Gmail action cleanup is scoped to the restaurant and action that started it", () => {
  const gmail = source("app/settings/gmail.tsx");

  assert.match(
    gmail,
    /requestIdRef\.current \+= 1;\s*actionGenerationRef\.current \+= 1;\s*actionLockRef\.current = null;/,
    "a restaurant reset retires every running action"
  );
  for (const action of ["connect", "disconnect"]) {
    const start = gmail.indexOf(`async function ${action}() {`);
    assert.notEqual(start, -1, `${action} action is missing`);
    const body = gmail.slice(start, gmail.indexOf("\n  }\n", start));
    assert.match(
      body,
      new RegExp(`const restaurantId = restaurant\\.id;\\s*const actionGeneration = \\+\\+actionGenerationRef\\.current;\\s*actionLockRef\\.current = "${action}";`),
      `${action} must capture its restaurant and generation before locking`
    );
    assert.match(
      body,
      /finally \{\s*if \(isCurrentAction\(restaurantId, actionGeneration\)\) \{\s*actionLockRef\.current = null;\s*setBusyAction\(null\);\s*\}\s*\}/,
      `${action} may release only its own lock and busy state`
    );
    assert.equal(body.match(/actionLockRef\.current = null/g)?.length, 1, `${action} has one guarded release`);
    assert.equal(body.match(/setBusyAction\(null\)/g)?.length, 1, `${action} has one guarded busy reset`);
  }
  assert.match(
    gmail,
    /const lifecycleRefs = \{ requestId: requestIdRef, actionLock: actionLockRef, actionGeneration: actionGenerationRef \};/
  );
  assert.match(
    gmail,
    /async function refresh\(\) \{\s*if \(!restaurant\) return;\s*await runGmailRefresh\(lifecycleRefs, setBusyAction, \(refreshGeneration\) => \{\s*setNotice\(null\);\s*return load\(false, \{ refreshGeneration \}\);\s*\}\);\s*\}/,
    "refresh locks and releases only through its production transition"
  );
});

test("Gmail connect and disconnect discard late results from a retired action", () => {
  const gmail = source("app/settings/gmail.tsx");
  const guard = "if \\(!isCurrentAction\\(restaurantId, actionGeneration\\)\\) return;";

  assert.match(
    gmail,
    /function isCurrentAction\(restaurantId: string, generation: number\) \{\s*return isGmailActionCurrent\(\s*\{ restaurantId, generation \},\s*\{ restaurantId: activeRestaurantIdRef\.current, generation: actionGenerationRef\.current \}\s*\);\s*\}/,
    "the screen compares the captured action against the live restaurant and generation"
  );

  for (const [action, awaitCount] of [["connect", 3], ["disconnect", 1]] as const) {
    const start = gmail.indexOf(`async function ${action}() {`);
    assert.notEqual(start, -1, `${action} action is missing`);
    const body = gmail.slice(start, gmail.indexOf("\n  }\n", start));

    assert.equal(body.match(/\bawait\b/g)?.length, awaitCount, `${action} await count changed`);
    assert.equal(
      body.match(new RegExp(`await [^;]+;\\s*${guard}`, "g"))?.length,
      awaitCount,
      `${action} must re-check the action immediately after every await`
    );
    assert.match(
      body,
      new RegExp(`\\} catch \\(\\w+\\) \\{\\s*${guard}\\s*setNotice\\(`),
      `${action} may raise a failure notice only for its own action`
    );
    assert.doesNotMatch(
      body,
      /activeRestaurantIdRef/,
      `${action} must not fall back to a restaurant-only check`
    );
  }

  assert.match(
    gmail,
    new RegExp(
      `await Linking\\.canOpenURL\\(result\\.authorizationUrl\\);\\s*${guard}[\\s\\S]*?await Linking\\.openURL\\(result\\.authorizationUrl\\);`
    ),
    "a switched-away connect must not open stale authorization"
  );
});

test("workspace mutations stop stale continuations and session state is latest-wins", () => {
  const inventoryDetail = source("app/inventory/[id].tsx");
  const orderDetail = source("app/orders/[id].tsx");
  const recipes = source("app/settings/recipes.tsx");
  const session = source("contexts/MiseSessionContext.tsx");

  assert.match(inventoryDetail, /await updateInventoryItem[\s\S]*activeRestaurantIdRef\.current !== restaurantId/);
  assert.match(orderDetail, /await persistNote\(\)[\s\S]*activeRestaurantIdRef\.current !== restaurantId[\s\S]*await sendSupplierOrderEmail/);
  assert.match(recipes, /selectedInventoryItem\.restaurant_id !== restaurantId/);
  assert.match(recipes, /queueIngredientSave/);
  assert.match(recipes, /saveTimersRef/);
  assert.match(recipes, /, 700\)/);
  assert.match(recipes, /immediate:\s*true/);
  assert.match(recipes, /draftQuantities/);
  assert.match(recipes, /hasSuccessfullyLoadedRef\.current = false/);
  assert.match(recipes, /setDraftQuantities\(\{\}\)/);

  assert.match(session, /userRef\.current/);
  assert.match(session, /isDemoModeRef\.current/);
  assert.match(session, /saveSnapshot\(\{\s*user:\s*userRef\.current/);
  assert.match(session, /posRequestIdRef/);
  assert.match(session, /activeRestaurantIdRef\.current !== expectedRestaurantId/);
  assert.match(session, /switchRequestIdRef/);
  assert.match(session, /sessionRequestIdRef/);
  assert.match(session, /sessionRequestId\s*!==\s*sessionRequestIdRef\.current/);
  assert.match(session, /storageQueueRef/);
  assert.match(session, /subscribeToTenantAuthorizationDenials/);
  assert.match(session, /revalidateLiveMemberships/);
  assert.match(session, /activeId\s*&&\s*!activeMembership/);
  assert.match(session, /sessionRequestIdRef\.current \+= 1/);
  assert.match(session, /setRestaurant\(null\)/);
  assert.match(session, /setMemberships\(\[\]\)/);
  assert.match(session, /AppState\.addEventListener\("change"/);
});

test("membership changes are pushed over Realtime scoped to the signed-in user", () => {
  const session = source("contexts/MiseSessionContext.tsx");

  assert.match(session, /channel\(`restaurant-memberships:\$\{authUser\.id\}`\)/, "channel name is per-user");
  assert.match(session, /"postgres_changes"/, "subscribes to postgres change events");
  assert.match(session, /table:\s*"restaurant_memberships"/, "watches the membership table");
  assert.match(
    session,
    /filter:\s*`user_id=eq\.\$\{authUser\.id\}`/,
    "server-side filter restricts events to the subscriber's own membership rows"
  );
  assert.match(
    session,
    /if \(status === "SUBSCRIBED"\) void revalidateLiveMemberships\(\)/,
    "revalidates after (re)connect so missed events are recovered"
  );
  assert.match(session, /removeChannel\(membershipChannel\)/, "cleans up the channel on unmount");
  assert.match(session, /300_000/, "keeps a 5-minute polling safety net, not a 10-second hot loop");
  assert.doesNotMatch(session, /10_000/, "the 10-second membership poll is gone");
});

test("repository permission failures trigger live membership revalidation", () => {
  const repository = source("services/repositories/supabaseRepository.ts");
  const events = source("services/tenantAuthorizationEvents.ts");

  assert.match(repository, /throwRepositoryError\(error, restaurantId\)/);
  assert.match(repository, /throwRepositoryError\(error, typeof body\.restaurantId/);
  assert.match(events, /code === "42501"/);
  assert.match(events, /status === 401/);
  assert.match(events, /status === 403/);
  assert.match(events, /notifyTenantAuthorizationDenied/);
});

test("manual tab controls expose their selected state on web", () => {
  const segmentedControl = source("components/ui/SegmentedControl.tsx");
  assert.match(segmentedControl, /accessibilityRole="tab"/);
  assert.match(segmentedControl, /aria-selected=\{selected\}/);

  for (const path of [
    "app/(tabs)/inventory.tsx",
    "app/(tabs)/insights.tsx",
    "app/(tabs)/orders.tsx"
  ]) {
    const screen = source(path);
    assert.match(screen, /components\/ui\/SegmentedControl/);
    assert.match(screen, /<(?:FilterRow|SegmentedControl)/);
  }
});
