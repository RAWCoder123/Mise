import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("Home keeps local demo state visibly disclosed", () => {
  const home = readFileSync("app/(tabs)/home.tsx", "utf8");
  assert.match(home, /visibleBrief\?\.demoLabeled/);
  assert.match(home, /t\("home\.demo\.label"\)/);
});

test("Home supplier-send review opens the exact draft instead of executing or dropping at the hub", () => {
  const home = readFileSync("app/(tabs)/home.tsx", "utf8");
  assert.match(home, /card\.actionId && card\.orderId/);
  assert.match(home, /pathname: "\/orders\/\[id\]", params: \{ id: card\.orderId \}/);
});

test("Today promotes and fully reveals the operator-selected task bucket", () => {
  const today = readFileSync("app/(tabs)/today.tsx", "utf8");
  assert.match(today, /\[focus, \.\.\.GROUP_ORDER\.filter\(\(key\) => key !== focus\)\]/);
  assert.match(today, /key === focus \? grouped\[key\] : grouped\[key\]\.slice\(0, GROUP_CAPS\[key\]\)/);
});

test("Today keeps floor-note completion behind the restaurant role gate", () => {
  const screen = readFileSync("app/(tabs)/today.tsx", "utf8");

  assert.match(
    screen,
    /const floorNotesEditable = presentRestaurantScopedHubActionsEditable\(\{[\s\S]{0,200}allowed: canManageBrief,[\s\S]{0,200}busy: Boolean\(busyFloorNoteId\)/
  );
  assert.match(screen, /if \(!restaurant \|\| !floorNotesEditable\) return;/);
  assert.match(screen, /disabled=\{!floorNotesEditable\}/);
});

test("Today consumes pilot readiness fail-closed and surfaces repair routes", () => {
  const today = readFileSync("app/(tabs)/today.tsx", "utf8");
  const gate = readFileSync("services/presentation/todayPilotReadiness.ts", "utf8");
  assert.match(today, /fetchPilotReadiness\(restaurantId\)/);
  assert.match(today, /todayPilotReadinessGate\(/);
  assert.match(today, /canManageConnections/);
  assert.match(today, /canDeleteRestaurantData/);
  assert.match(today, /setPilotReadiness\(null\)/);
  assert.match(today, /Fail closed: never leave a prior restaurant's readiness/);
  assert.match(today, /today\.readiness\.unavailableTitle/);
  assert.match(today, /gate\.actions\.map/);
  assert.match(today, /action\.actionable && action\.route/);
  assert.match(gate, /pos_sales: "\/settings\/pos"/);
  assert.match(gate, /recipe_coverage: "\/settings\/recipes"/);
  assert.match(gate, /email_delivery: "\/settings\/gmail"/);
  assert.match(gate, /today\.readiness\.action\.posOwner/);
  assert.match(gate, /canManageConnections/);
});

test("POS readiness failures remain visible and retryable instead of failing open", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");
  assert.match(pos, /setReadinessLoadError\(true\)/);
  assert.match(pos, /pos\.readiness\.unavailableTitle/);
  assert.match(pos, /onAction=\{\(\) => void loadPilotReadiness\(\)\}/);
  assert.match(pos, /visibleReadinessLoadError \? \(/);
});

test("POS mapping review count failures replace indefinite loading with visible retry", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(pos, /const \[mappingReviewLoadError, setMappingReviewLoadError\] = useState\(false\)/);
  assert.match(pos, /setMappingReviewLoadError\(true\)/);
  assert.match(pos, /captureMiseError\(mappingLoadError,[\s\S]{0,180}operation: "load_mapping_review_count"/);
  assert.match(pos, /mappingReviewLoadError \? \(/);
  assert.match(pos, /title=\{t\("pos\.mappings\.loadErrorTitle"\)\}/);
  assert.match(pos, /message=\{t\("pos\.mappings\.loadErrorBody"\)\}/);
  assert.match(pos, /actionAccessibilityLabel=\{t\("pos\.mappings\.retryAccessibility"\)\}/);
  assert.match(pos, /onAction=\{\(\) => void loadMappingReviewCount\(\)\}/);
  assert.equal(catalog.match(/"pos\.mappings\.retryAccessibility"/g)?.length, 3);
});

test("POS soft-refresh load failures present unavailable status instead of false not-connected", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(pos, /hubUnavailable\s*=\s*hubLoadState === "error"/);
  assert.match(pos, /hubPresentationReady\s*\?\s*integration\s*:\s*null/);
  assert.match(pos, /hubLoadError\s*\?/);
  assert.match(pos, /actionLabel=\{t\("common\.retry"\)\}/);
  assert.match(pos, /actionAccessibilityLabel=\{t\("pos\.error\.retryAccessibility"\)\}/);
  assert.match(pos, /onAction=\{\(\) => void loadIntegration\(true\)\}/);
  assert.match(pos, /pos\.hero\.unavailable/);
  assert.match(pos, /pos\.status\.unavailable/);
  assert.match(pos, /pos\.square\.unavailableMeta/);
  assert.match(pos, /captureMiseError\(loadError/);
  assert.match(pos, /presentRestaurantScopedHubActionsEditable/);
  assert.doesNotMatch(
    pos,
    /setNotice\(\{\s*tone: "danger",\s*title: t\("pos\.error\.loadTitle"\)/
  );

  assert.match(catalog, /"pos\.hero\.unavailable"/);
  assert.match(catalog, /"pos\.status\.unavailable"/);
  assert.match(catalog, /"pos\.status\.unavailableBadge"/);
  assert.match(catalog, /"pos\.square\.unavailableMeta"/);
  assert.match(catalog, /"pos\.error\.retryAccessibility"/);
  assert.match(catalog, /Connect, disconnect, and sync stay locked/);
});

test("POS retry keeps status unavailable until fresh authority loads", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");

  assert.match(
    pos,
    /if \(showLoading\) setLoadingIntegration\(true\);\s*try \{\s*const next = await fetchSquarePosIntegration\(restaurantId\);/
  );
  assert.match(
    pos,
    /setLoadedRestaurantId\(restaurantId\);\s*setHubLoadErrorRestaurantId\(null\);/
  );
});

test("POS initial load never presents unknown connection authority as disconnected", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(pos, /: hubLoading\s*\?\s*t\("pos\.hero\.loading"\)/);
  assert.match(pos, /: hubLoading\s*\?\s*t\("pos\.status\.loading"\)/);
  assert.match(
    pos,
    /const liveHeroMeta = hubUnavailable[\s\S]{0,160}: hubLoading\s*\?\s*t\("common\.loading"\)/
  );
  assert.match(
    pos,
    /: hubUnavailable\s*\?\s*t\("pos\.status\.unavailableBadge"\)\s*:\s*hubLoading\s*\?\s*t\("common\.loading"\)/
  );
  assert.match(
    pos,
    /const squareConnectionMeta = hubUnavailable\s*\?\s*t\("pos\.square\.unavailableMeta"\)\s*:\s*hubLoading/
  );
  assert.match(catalog, /"pos\.hero\.loading"/);
  assert.match(catalog, /"pos\.status\.loading"/);
});

test("POS presentation state never crosses restaurant changes", () => {
  const pos = readFileSync("app/settings/pos.tsx", "utf8");

  assert.match(pos, /isLoading: sessionLoading/);
  assert.match(
    pos,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    pos,
    /const hubLoadError = Boolean\(restaurant && hubLoadErrorRestaurantId === restaurant\.id\)/
  );
  assert.match(pos, /const hubLoading = sessionLoading \|\|/);
  assert.match(
    pos,
    /const hubPresentationReady = Boolean\(!sessionLoading && restaurant && hubReady\)/
  );
  assert.match(
    pos,
    /presentRestaurantScopedHubActionsEditable\(\{[\s\S]{0,120}hubReady: hubPresentationReady/
  );
  assert.match(pos, /disabled=\{!hubPresentationReady\}/);
  assert.match(pos, /const visibleIntegration = hubPresentationReady \? integration : null/);
  assert.match(pos, /const visibleNotice = hubPresentationReady \? notice : null/);
  assert.match(
    pos,
    /const visibleReadinessLoadError = hubPresentationReady && readinessLoadError/
  );
  assert.match(
    pos,
    /const visiblePilotReadiness = hubPresentationReady \? pilotReadiness : null/
  );
  assert.match(pos, /const visibleMessage = hubPresentationReady \? message : null/);
  assert.match(
    pos,
    /hubUnavailable\s*\?\s*t\("pos\.square\.unavailableMeta"\)\s*:\s*canManage\s*\?\s*t\("common\.loading"\)/
  );
  assert.match(pos, /const handledSquareResultRef = useRef/);
  assert.match(pos, /if \(!square\) \{\s*handledSquareResultRef\.current = null;\s*return;/);
  assert.match(
    pos,
    /if \(!restaurant \|\| handledSquareResultRef\.current === square\) return;/
  );
  // Soft contested: tip planning-sync + refund attention stay gated on ready presentation.
  assert.match(pos, /posPlanningNeedsOperatorAttention/);
  assert.match(pos, /readNonItemizedSquareRefundAttention/);
  assert.match(pos, /hubPresentationReady && visiblePlanningAttention/);
  assert.match(pos, /hubPresentationReady \? <PosDepletionDiagnosticsCard \/> : null/);
});

test("Gmail soft-refresh load failures present unavailable status instead of false not-connected", () => {
  const gmail = readFileSync("app/settings/gmail.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(gmail, /hubUnavailable\s*=\s*hubLoadState === "error"/);
  assert.match(gmail, /hubReady\s*\?\s*connection\s*:\s*null/);
  assert.match(gmail, /hubUnavailable\s*\?\s*"unavailable"/);
  assert.match(gmail, /hubLoadError\s*\?/);
  assert.match(gmail, /actionLabel=\{t\("common\.retry"\)\}/);
  assert.match(gmail, /actionAccessibilityLabel=\{t\("settings\.gmail\.error\.retryAccessibility"\)\}/);
  assert.match(gmail, /onAction=\{\(\) => void load\(true\)\}/);
  assert.match(gmail, /settings\.gmail\.status\.unavailable/);
  assert.match(gmail, /settings\.gmail\.detail\.unavailable/);
  assert.match(gmail, /captureMiseError\(loadError/);
  assert.match(gmail, /presentRestaurantScopedHubActionsEditable/);
  assert.doesNotMatch(
    gmail,
    /setNotice\(\{\s*tone: "danger",\s*title: t\("settings\.gmail\.error\.loadTitle"\)/
  );

  assert.match(catalog, /"settings\.gmail\.status\.unavailable"/);
  assert.match(catalog, /"settings\.gmail\.detail\.unavailable"/);
  assert.match(catalog, /"settings\.gmail\.error\.retryAccessibility"/);
  assert.match(catalog, /Connect and disconnect stay locked/);
});

test("Gmail retry keeps status unavailable until fresh authority loads", () => {
  const gmail = readFileSync("app/settings/gmail.tsx", "utf8");

  assert.match(
    gmail,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    gmail,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
  assert.match(
    gmail,
    /if \(showLoading\) setLoading\(true\);\s*try \{\s*const nextConnection = await fetchEmailConnectionState\(restaurantId\);/
  );
  assert.match(
    gmail,
    /await fetchEmailConnectionState\(restaurantId\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setConnection\(nextConnection\);[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadError\)/,
    "only an accepted success clears the error"
  );
  assert.equal(
    gmail.match(/const load = useCallback\([\s\S]*?\}, \[restaurant\?\.id\]\);/)?.[0]
      ?.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
});

test("Home gates one-tap recommendation approve on fail-closed pilot readiness", () => {
  const home = readFileSync("app/(tabs)/home.tsx", "utf8");
  assert.match(home, /fetchPilotReadiness\(restaurantId\)/);
  assert.match(home, /homePilotReadinessGate\(/);
  assert.match(home, /canOneTapRecommend=\{readinessGate\.canOneTapRecommend\}/);
  assert.match(home, /if \(!readinessGate\.canOneTapRecommend\)/);
  assert.match(home, /router\.push\("\/settings\/pos"\)/);
  assert.match(home, /home\.approvals\.reviewSetup/);
});

test("Orders gates recommendation approve on the same fail-closed pilot readiness contract", () => {
  const orders = readFileSync("app/(tabs)/orders.tsx", "utf8");
  assert.match(orders, /fetchPilotReadiness\(restaurantId\)/);
  assert.match(orders, /pilotRecommendUiGate\(/);
  assert.match(orders, /if \(!readinessGate\.canOneTapRecommend\)/);
  assert.match(orders, /setupBlocked=\{!readinessGate\.canOneTapRecommend\}/);
  assert.match(orders, /router\.push\("\/settings\/pos"\)/);
  assert.match(orders, /OrdersPilotReadinessNotice/);
});

test("Orders soft reload invalidates pilot readiness before replacement data arrives", () => {
  const orders = readFileSync("app/(tabs)/orders.tsx", "utf8");
  // Soft refresh must clear readiness immediately so approve cannot race on a stale gate.
  assert.match(
    orders,
    /if \(!showLoading && loadedRestaurantRef\.current === restaurantId\) \{\s*setPilotReadiness\(null\);\s*setReadinessLoadError\(false\);\s*\}/
  );
  assert.match(orders, /pilotRecommendUiGate\(pilotReadiness, readinessLoadError\)/);
  assert.match(orders, /if \(!readinessGate\.canOneTapRecommend\)/);
});

test("Orders hub soft-refresh errors do not claim Gmail is disconnected", () => {
  const orders = readFileSync("app/(tabs)/orders.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(orders, /const hubUnavailable = hubLoadState === "error"/);
  assert.match(orders, /hubUnavailable\s*\?\s*"unavailable"/);
  assert.match(orders, /orders\.gmail\.unavailable\.title/);
  assert.match(orders, /orders\.gmail\.unavailable\.body/);
  assert.match(orders, /showGmailAction = canConnectGmail && !hubUnavailable/);
  assert.match(orders, /hubUnavailable \? null : draftOrders\.length === 0/);
  assert.match(orders, /hubUnavailable \? null : visibleRecommendations\.length === 0/);
  assert.match(orders, /hubUnavailable \? null : sentOrders\.length === 0/);
  assert.match(orders, /hubUnavailable \? null : completedOrders\.length === 0/);
  assert.match(orders, /captureMiseError\(loadFailure/);
  // Soft contested: tip pilot readiness soft-refresh invalidation stays intact.
  assert.match(
    orders,
    /if \(!showLoading && loadedRestaurantRef\.current === restaurantId\) \{\s*setPilotReadiness\(null\);\s*setReadinessLoadError\(false\);\s*\}/
  );
  assert.match(orders, /OrdersPilotReadinessNotice/);
  assert.match(catalog, /"orders\.gmail\.unavailable\.title": "Gmail status unavailable"/);
  assert.match(catalog, /"orders\.gmail\.unavailable\.body":/);
  assert.equal((catalog.match(/"orders\.gmail\.unavailable\.title":/g) || []).length, 3);
  assert.equal((catalog.match(/"orders\.gmail\.unavailable\.body":/g) || []).length, 3);
});

test("Orders hub retry keeps Gmail unavailable until fresh authority loads", () => {
  const orders = readFileSync("app/(tabs)/orders.tsx", "utf8");

  assert.match(
    orders,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    orders,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
  assert.match(
    orders,
    /await Promise\.all\(\[[\s\S]*fetchEmailConnectionState\(restaurantId\)[\s\S]*\]\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadFailure\)/,
    "only an accepted success clears the error"
  );
  assert.equal(
    orders
      .match(
        /const load = useCallback\(\s*async \(showLoading = false\) => \{[\s\S]*?\},\s*\[formatNumber, restaurant\?\.id\]\s*\);/
      )?.[0]
      ?.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
});

test("Inventory soft-refresh failures do not claim empty stock matches", () => {
  const inventory = readFileSync("app/(tabs)/inventory.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(inventory, /const hubUnavailable = hubLoadState === "error"/);
  assert.match(inventory, /captureMiseError\(loadFailure/);
  assert.match(inventory, /inventory\.emptyMatches\.unavailable\.title/);
  assert.match(inventory, /inventory\.emptyMatches\.unavailable\.body/);
  assert.match(
    inventory,
    /hubUnavailable \? \([\s\S]*emptyMatches\.unavailable[\s\S]*\) : hubReady \? \([\s\S]*emptyMatches\.title/
  );
  assert.match(inventory, /hubUnavailable \? \([\s\S]*RetryNotice/);
  // Soft contested: tip staff-waste tip and count actions stay hubReady-gated.
  assert.match(inventory, /showStaffWasteTip && hubReady/);
  assert.match(inventory, /showStockBrowser && hubReady && \(canDraftCount \|\| openCountSessionId\)/);

  assert.match(catalog, /"inventory\.emptyMatches\.unavailable\.title":/);
  assert.match(catalog, /"inventory\.emptyMatches\.unavailable\.body":/);
  assert.equal((catalog.match(/"inventory\.emptyMatches\.unavailable\.title":/g) || []).length, 3);
  assert.equal((catalog.match(/"inventory\.emptyMatches\.unavailable\.body":/g) || []).length, 3);
});

test("Inventory hub retry keeps status unavailable until fresh authority loads", () => {
  const inventory = readFileSync("app/(tabs)/inventory.tsx", "utf8");

  assert.match(
    inventory,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    inventory,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
  assert.match(
    inventory,
    /await Promise\.all\(\[[\s\S]*fetchInventoryOutlookItems\(restaurantId\)[\s\S]*\]\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadFailure\)/,
    "only an accepted success clears the error"
  );
  assert.equal(
    inventory
      .match(
        /const load = useCallback\(async \(\) => \{[\s\S]*?\}, \[restaurant\?\.id\]\);/
      )?.[0]
      ?.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
});

test("Insights soft-refresh failures do not claim empty learning or missing sales", () => {
  const insights = readFileSync("app/(tabs)/insights.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(insights, /const hubUnavailable = hubLoadState === "error"/);
  assert.match(insights, /captureMiseError\(loadFailure/);
  assert.match(insights, /insights\.summary\.unavailable/);
  assert.match(insights, /insights\.summary\.unavailableBody/);
  assert.match(insights, /insights\.nextStep\.unavailable/);
  assert.match(insights, /hubUnavailable \? null : \(/);
  assert.match(insights, /unavailable=\{hubUnavailable\}/);
  assert.match(insights, /insights\.trend\.unavailable\.title/);
  assert.match(insights, /insights\.analytics\.unavailable\.title/);
  assert.ok(
    insights.indexOf("hubUnavailable ? null : (") < insights.indexOf('insights.brief.emptyLearning.title'),
    "empty-learning copy must remain behind the hubUnavailable gate"
  );

  assert.match(catalog, /"insights\.summary\.unavailable":/);
  assert.match(catalog, /"insights\.summary\.unavailableBody":/);
  assert.match(catalog, /"insights\.nextStep\.unavailable":/);
  assert.match(catalog, /"insights\.trend\.unavailable\.title":/);
  assert.match(catalog, /"insights\.analytics\.unavailable\.title":/);
  assert.equal((catalog.match(/"insights\.summary\.unavailable":/g) || []).length, 3);
  assert.equal((catalog.match(/"insights\.trend\.unavailable\.title":/g) || []).length, 3);
  assert.equal((catalog.match(/"insights\.analytics\.unavailable\.title":/g) || []).length, 3);
});

test("Insights hub retry keeps status unavailable until fresh authority loads", () => {
  const insights = readFileSync("app/(tabs)/insights.tsx", "utf8");

  assert.match(
    insights,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    insights,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
  assert.match(
    insights,
    /await Promise\.all\(\[[\s\S]*fetchInsights\(restaurantId\)[\s\S]*\]\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadFailure\)/,
    "only an accepted success clears the error"
  );
  assert.equal(
    insights
      .match(
        /const load = useCallback\(async \(\) => \{[\s\S]*?\}, \[restaurant\?\.id\]\);/
      )?.[0]
      ?.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
});

test("Settings hub soft-refresh errors do not claim Gmail is disconnected or suppliers are zero", () => {
  const settings = readFileSync("app/(tabs)/settings.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(settings, /const hubUnavailable = hubLoadState === "error"/);
  assert.match(settings, /gmailConnectionBadge\(visibleEmailConnection, t, hubUnavailable\)/);
  assert.match(settings, /if \(hubUnavailable\) return t\("settings\.gmail\.status\.unavailable"\)/);
  assert.match(settings, /settings\.operations\.suppliers\.unavailable/);
  assert.match(settings, /actionLabel=\{message\.key === "settings\.notice\.loadError" \? t\("common\.retry"\) : undefined\}/);
  assert.match(settings, /settings\.notice\.loadErrorRetryAccessibility/);
  assert.match(catalog, /"settings\.gmail\.status\.unavailable": "Unavailable"/);
  assert.match(catalog, /"settings\.operations\.suppliers\.unavailable": "Unavailable"/);
  assert.match(catalog, /"settings\.notice\.loadErrorBody":/);
  assert.equal((catalog.match(/"settings\.gmail\.status\.unavailable":/g) || []).length, 3);
  assert.equal((catalog.match(/"settings\.operations\.suppliers\.unavailable":/g) || []).length, 3);
  assert.equal((catalog.match(/"settings\.notice\.loadErrorBody":/g) || []).length, 3);
});

test("Settings hub retry keeps status unavailable until fresh authority loads", () => {
  const settings = readFileSync("app/(tabs)/settings.tsx", "utf8");

  assert.match(
    settings,
    /const \[hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId\]/
  );
  assert.match(
    settings,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
  assert.match(
    settings,
    /await Promise\.all\(\[[\s\S]*fetchEmailConnectionState\(restaurantId\)[\s\S]*\]\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadError\)/,
    "only an accepted success clears the error"
  );
  assert.equal(
    settings.match(/const load = useCallback\([\s\S]*?\}, \[isDemoMode, restaurant\?\.id\]\);/)?.[0]
      ?.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
});
