import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("Gmail client workflows stay typed, tenant-scoped, and behind backend functions", () => {
  const application = readFileSync("services/application/orders.ts", "utf8");
  const actionApplication = readFileSync("services/application/miseActions.ts", "utf8");
  const hostedRepository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const demoRepository = readFileSync("services/repositories/demoRepository.ts", "utf8");
  const sendFunction = readFileSync("supabase/functions/send-supplier-email/index.ts", "utf8");
  const envelopeMigration = readFileSync(
    "supabase/migrations/20260814130000_supplier_send_envelope_approval.sql",
    "utf8"
  );
  const sendIntegrityMigration = readFileSync(
    "supabase/migrations/20260823062101_mise_003b_supplier_send_integrity.sql",
    "utf8"
  );

  assert.match(application, /export async function connectRestaurantGmail/);
  assert.match(application, /export async function disconnectRestaurantGmail/);
  assert.match(application, /export async function sendSupplierOrderEmail/);
  assert.match(application, /export async function previewSupplierSendContent/);
  assert.match(actionApplication, /export async function approveSupplierSendContent/);
  assert.match(application, /requireWorkflowId\(restaurantId, "restaurant"\)/);
  assert.match(application, /requireWorkflowId\(orderId, "supplier order"\)/);
  assert.match(
    application,
    /repository\.fetchEmailConnectionState\(requireWorkflowId\(restaurantId, "restaurant"\)\)/
  );

  assert.match(hostedRepository, /functions\.invoke\(functionName, \{ body \}\)/);
  assert.match(hostedRepository, /"link-gmail",\s*\{ restaurantId, action: "connect" \}/s);
  assert.match(hostedRepository, /"link-gmail",\s*\{ restaurantId, action: "disconnect" \}/s);
  assert.match(hostedRepository, /"send-supplier-email",\s*\{ restaurantId, orderId \}/s);
  assert.match(hostedRepository, /client\.rpc\("preview_supplier_send_content"/);
  assert.match(hostedRepository, /client\.rpc\("approve_supplier_send_content"/);
  assert.doesNotMatch(hostedRepository, /fingerprintSupplierSendSnapshot|serializeSupplierSendSnapshot/);
  assert.match(hostedRepository, /p_reviewed_content_fingerprint: reviewedFingerprint/);
  assert.doesNotMatch(hostedRepository, /client\.rpc\("approve_supplier_send_envelope"/);
  assert.match(hostedRepository, /\.eq\("idempotency_key", `send_supplier_order:\$\{orderId\}`\)/);
  assert.match(demoRepository, /requireActiveDemoRestaurant\(state, restaurantId\)/);
  assert.match(demoRepository, /entry\.restaurant_id === restaurantId && entry\.id === orderId/);
  assert.match(demoRepository, /entry\.restaurant_id === restaurantId && entry\.provider === "gmail"/);
  assert.match(sendFunction, /rpc\(\s*"service_claim_supplier_email_send"/s);
  assert.match(sendFunction, /isClaimedSupplierEmail\(claimData, requestedMessageId\)/);
  assert.match(sendFunction, /sentToPreviouslyClaimedRecipient/);
  assert.match(sendFunction, /externalIdentityChangedDuringClaim/);
  assert.match(sendFunction, /isPostgresSerializationFailure\(error\)/);
  assert.match(sendFunction, /blockerCodes: \["send_verification_race"\]/);
  assert.match(sendFunction, /status: changed \? "send_content_changed" : "send_content_unapproved"/);
  assert.match(
    sendFunction,
    /from: claim\.from,[\s\S]*to: claim\.to,[\s\S]*subject: claim\.subject,[\s\S]*textBody: claim\.body/
  );
  assert.doesNotMatch(sendFunction, /rpc\("decide_mise_action"/);
  assert.match(demoRepository, /approvedSendContent/);
  assert.match(demoRepository, /throw new GmailIntegrationError\("approval_required"/);
  assert.match(envelopeMigration, /approved_envelope[\s\S]*approval_required/);
  assert.match(envelopeMigration, /for update;[\s\S]*service_claim_supplier_email_send_unchecked/);
  assert.ok(
    (envelopeMigration.match(/lower\(trim\(supplier\.supplier_name\)\) = lower\(trim\(order_row\.supplier_name\)\)/g) ?? []).length >= 2
  );
  assert.match(
    envelopeMigration,
    /lower\(trim\(recipient\.supplier_name\)\) = lower\(trim\(order_row\.supplier_name\)\)/
  );
  assert.match(sendIntegrityMigration, /preview_supplier_send_content/);
  assert.match(sendIntegrityMigration, /approve_supplier_send_content/);
  assert.match(sendIntegrityMigration, /revoke all on function public\.approve_supplier_send_envelope/);
  assert.match(sendIntegrityMigration, /approvedSendContent/);
  assert.doesNotMatch(application, /client_secret|refresh_token|access_token/i);
});

test("Gmail client validates provider responses and never trusts arbitrary authorization URLs", () => {
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");

  assert.match(repository, /url\.protocol !== "https:" \|\| url\.hostname !== "accounts\.google\.com"/);
  assert.match(repository, /url\.username \|\| url\.password/);
  assert.match(repository, /order\.id !== orderId \|\| order\.restaurant_id !== restaurantId/);
  assert.match(repository, /entry\.restaurant_id !== restaurantId/);
  assert.match(repository, /entry\.supplier_order_id !== orderId/);
  assert.match(repository, /entry\.status !== "ordered"/);
  assert.match(repository, /new Set\(orderedRecommendationIds\)\.size !== orderedRecommendationIds\.length/);
  assert.match(repository, /providerMessageId\.length <= 1024/);
  assert.match(repository, /candidateMessage\.trim\(\)\.slice\(0, 320\)/);
  assert.match(repository, /parseSupplierSendBlockerCodes\(payload\.blockerCodes\)/);
  assert.match(repository, /normalizeSupplierSendContentPreview\(data, restaurantId, orderId\)/);
});

test("Gmail settings and order delivery UI preserve roles, simulation disclosure, and safe recovery", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const orderDetail = readFileSync("app/orders/[id].tsx", "utf8");
  const layout = readFileSync("app/_layout.tsx", "utf8");
  const routeSmoke = readFileSync("scripts/mobile-route-smoke.mjs", "utf8");
  const layoutSmoke = readFileSync("scripts/mobile-layout-smoke.mjs", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");

  assert.match(settings, /canDeleteRestaurantData\(memberships, restaurant\?\.id\)/);
  assert.match(settings, /Linking\.canOpenURL\(result\.authorizationUrl\)/);
  assert.match(settings, /Linking\.openURL\(result\.authorizationUrl\)/);
  assert.match(settings, /activeRestaurantIdRef\.current !== restaurantId/);
  assert.match(settings, /settings\.gmail\.demo\.body/);
  assert.match(settings, /hubUnavailable\s*\?\s*"unavailable"/);
  assert.match(settings, /hubLoadError\s*\?/);
  assert.match(settings, /actionLabel=\{t\("common\.retry"\)\}/);
  assert.match(settings, /onAction=\{\(\) => void load\(true\)\}/);
  assert.match(settings, /settings\.gmail\.status\.unavailable/);
  assert.match(settings, /settings\.gmail\.detail\.unavailable/);
  assert.match(settings, /captureMiseError\(loadError/);
  assert.match(settings, /presentRestaurantScopedHubActionsEditable/);
  assert.doesNotMatch(settings, /refresh[_ ]?token|client[_ ]?secret|access[_ ]?token/i);
  assert.match(catalog, /"settings\.gmail\.status\.unavailable"/);
  assert.match(catalog, /"settings\.gmail\.detail\.unavailable"/);
  assert.match(catalog, /"settings\.gmail\.error\.retryAccessibility"/);

  assert.match(settings, /setLoadedRestaurantId\(null\)/);
  assert.match(settings, /resolveGmailReturnVerification/);
  assert.match(settings, /settings\.gmail\.verifying\.title/);
  assert.match(settings, /settings\.gmail\.connected\.title/);
  assert.match(settings, /settings\.gmail\.failed\.title/);
  assert.equal(catalog.match(/"settings\.gmail\.verifying\.title"/g)?.length, 3);
  assert.equal(catalog.match(/"settings\.gmail\.verifying\.body"/g)?.length, 3);
  for (const verifiedBody of [
    "Mise verified the sender for this restaurant.",
    "Mise verificó el remitente de este restaurante.",
    "Mise 已验证此餐厅的发件人。"
  ]) {
    assert.ok(
      catalog.includes(`"settings.gmail.connected.body": "${verifiedBody}"`),
      `connected copy must report completed verification: ${verifiedBody}`
    );
  }
  assert.match(
    settings,
    /else if \(result === "connected"\) \{\s*setNotice\(\{[^}]*title: t\("settings\.gmail\.unverified\.title"\),\s*message: t\("settings\.gmail\.unverified\.body"\)/,
    "an unconfirmed connected return must not claim Google failed authorization"
  );
  assert.match(
    settings,
    /else \{\s*setNotice\(\{[^}]*title: t\("settings\.gmail\.failed\.title"\),\s*message: t\("settings\.gmail\.failed\.body"\)/,
    "a connection_failed return keeps the provider-failure copy"
  );
  assert.equal(catalog.match(/"settings\.gmail\.unverified\.title"/g)?.length, 3);
  assert.equal(catalog.match(/"settings\.gmail\.unverified\.body"/g)?.length, 3);
  assert.match(
    settings,
    /gmailReturnVerification === "verifying" \? \(\s*<View style=\{styles\.stack\}>\s*\{demoDisclosure\}\s*<StatusNotice\s[^>]*settings\.gmail\.verifying\.title/,
    "the verifying branch keeps the demo disclosure"
  );
  assert.match(settings, /const demoDisclosure = isDemoMode \? \([\s\S]*?settings\.gmail\.demo\.body/);
  assert.equal(settings.match(/\{demoDisclosure\}/g)?.length, 2);
  assert.match(
    settings,
    /<StatusNotice\s+accessible\s+aria-busy\s+tone="neutral"\s+title=\{t\("settings\.gmail\.verifying\.title"\)\}/,
    "the verifying notice is one accessible element with busy semantics on native and web"
  );

  assert.match(orderDetail, /canManageRestaurantData\(memberships, restaurant\?\.id\)/);
  assert.match(orderDetail, /canDeleteRestaurantData\(memberships, restaurant\?\.id\)/);
  assert.match(orderDetail, /emailConnection\?\.status !== "connected"/);
  assert.match(orderDetail, /prepareSupplierEmailPayload/);
  assert.match(orderDetail, /orders\.detail\.review\.to/);
  assert.match(orderDetail, /approveSupplierSendContent/);
  assert.doesNotMatch(orderDetail, /decideMiseAction/);
  assert.match(orderDetail, /await sendSupplierOrderEmail\(restaurantId, savedOrder\.id\)/);
  assert.match(orderDetail, /orders\.detail\.notice\.demoSentBody/);
  assert.match(orderDetail, /result\.sentToPreviouslyClaimedRecipient/);
  assert.match(orderDetail, /orders\.detail\.notice\.claimedRecipientBody/);
  assert.match(orderDetail, /isSupplierSendVerificationRace\(error\)/);
  assert.match(orderDetail, /orders\.detail\.error\.verificationRaceTitle/);
  assert.match(orderDetail, /recovery: "retry"/);
  assert.match(orderDetail, /blockerCodes\.includes\("send_verification_race"\)/);
  assert.doesNotMatch(orderDetail, /fingerprintSupplierSendSnapshot|serializeSupplierSendSnapshot/);
  assert.doesNotMatch(orderDetail, /domain\/supplierSendContent/);
  assert.match(catalog, /Mise updated the demo workflow\. No email was sent\./);
  assert.doesNotMatch(orderDetail, /markSupplierOrderSent/);

  assert.match(layout, /<Stack\.Screen name="settings\/gmail" \/>/);
  assert.match(layout, /<Stack\.Screen name="settings\/suppliers" \/>/);
  assert.match(routeSmoke, /"\/settings\/gmail"/);
  assert.match(layoutSmoke, /"\/settings\/gmail"/);
  assert.match(routeSmoke, /"\/settings\/language"/);
  assert.match(layoutSmoke, /"\/settings\/language"/);
  assert.match(routeSmoke, /"\/settings\/suppliers"/);
  assert.match(layoutSmoke, /"\/settings\/suppliers"/);
});

function sourceBetween(text: string, start: string, end: string) {
  const from = text.indexOf(start);
  assert.notEqual(from, -1, `missing source marker: ${start}`);
  const to = text.indexOf(end, from + start.length);
  assert.notEqual(to, -1, `missing source marker: ${end}`);
  return text.slice(from, to + end.length);
}

test("Gmail load errors stay in force until an accepted successful read", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const load = sourceBetween(settings, "const load = useCallback(", "}, [restaurant?.id]);");

  assert.equal(
    load.match(/setHubLoadErrorRestaurantId\(null\)/g)?.length,
    1,
    "an in-flight retry must not clear the error while retained authority makes the hub ready"
  );
  assert.match(
    load,
    /await fetchEmailConnectionState\(restaurantId\);\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;[\s\S]*setConnection\(nextConnection\);[\s\S]*setHubLoadErrorRestaurantId\(null\);[\s\S]*\} catch \(loadError\)/,
    "only an accepted success clears the error"
  );
  assert.match(
    settings,
    /const hubLoadError = hubLoadErrorRestaurantId === restaurant\?\.id;/,
    "Retry must not carry a previous restaurant's error into the first switch render"
  );
});

test("Gmail connection-evidence notices are scoped and rechecked by accepted reads", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const load = sourceBetween(settings, "const load = useCallback(", "}, [restaurant?.id]);");

  assert.match(
    load,
    /setNotice\(\(current\) => retainGmailNoticeAfterLoad\(current, \{\s*restaurantId,\s*connectionStatus: nextConnection\?\.status \?\? null\s*\}\)\);[\s\S]*\} catch \(loadError\)/
  );
  for (const [notice, evidence] of [
    ["connected", "connected"],
    ["demoConnected", "connected"],
    ["unverified", "not_connected"],
    ["disconnected", "not_connected"]
  ]) {
    assert.match(
      settings,
      new RegExp(`setNotice\\(\\{\\s*restaurantId,\\s*evidence: "${evidence}",[^}]*title: t\\("settings\\.gmail\\.${notice}\\.title"\\)`),
      `${notice} must be scoped to its restaurant and connection evidence`
    );
  }
});

test("Gmail focus yields the initial read to the return effect, even when focus initializes late", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const focus = sourceBetween(settings, "useFocusEffect(\n", "\n  );");

  assert.equal(settings.match(/\buseFocusEffect\(/g)?.length, 1, "there is one focus callback");
  assert.match(focus, /\}, \[consumeTerminalGmailReturn, load, restaurant\?\.id\]\)/);
  assert.match(
    focus,
    /if \(shouldDeferGmailRead\(\s*gmailReturnParamRef\.current,\s*isGmailReturnReadInFlight\(returnReadGenerationRef\.current, requestIdRef\.current\),\s*returnReadOwnsFocusRef\.current\s*\)\) \{\s*consumeTerminalGmailReturn\(\);\s*return;\s*\}\s*void load\(presentedRestaurantIdRef\.current !== restaurant\?\.id\);/
  );
  assert.match(settings, /gmailReturnParamRef\.current = gmail;/);
  assert.match(
    settings,
    /returnReadOwnsFocusRef\.current = navigation\.isFocused\(\);[\s\S]*?setClaimedReturnResult\(result\);[\s\S]*?if \(result === "connected"\) \{\s*setLoadedRestaurantId\(null\);\s*setHubLoadErrorRestaurantId\(null\);\s*\}\s*void load\(false, \{ ownsGmailReturn: true \}\);/,
    "the return effect claims its focus interval, drops old authority, and starts the read that owns the return"
  );
  const load = sourceBetween(settings, "const load = useCallback(", "}, [restaurant?.id]);");
  assert.match(
    load,
    /const requestId = startGmailRead\(lifecycleRefs, setBusyAction, refreshGeneration\);\s*if \(ownsGmailReturn\) returnReadGenerationRef\.current = requestId;[\s\S]*await fetchEmailConnectionState/,
    "ownership is bound to the generation that decides whether the read is accepted"
  );
  assert.match(
    load,
    /returnReadGenerationRef\.current = releaseGmailReturnRead\(returnReadGenerationRef\.current, requestId\);/,
    "an obsolete read can release only its own generation"
  );
  assert.match(
    settings,
    /navigation\.addListener\("blur", \(\) => \{\s*returnReadOwnsFocusRef\.current = false;/,
    "only the original focus interval is covered; a subsequent refocus can load normally"
  );
  assert.match(
    settings,
    /if \(state === "active" && restaurant && !shouldDeferGmailRead\(\s*gmailReturnParamRef\.current,\s*isGmailReturnReadInFlight\(returnReadGenerationRef\.current, requestIdRef\.current\)\s*\)\) \{\s*void load\(false\);/,
    "a foreground event cannot race the initial return read either"
  );
});

test("Gmail clears only a terminal query for this focused route and keeps failed reads retryable", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const consume = sourceBetween(settings, "const consumeTerminalGmailReturn = useCallback(", "}, [navigation]);");
  const resolve = sourceBetween(settings, "const gmailReturnVerification =", "const demoDisclosure");

  assert.equal(settings.match(/router\.setParams\(\{/g)?.length, 1);
  assert.match(
    consume,
    /if \(claim\?\.phase !== "terminal" \|\| claim\.value\.result !== gmailReturnParamRef\.current \|\| !navigation\.isFocused\(\)\) return;\s*claim\.phase = "clearing";\s*router\.setParams\(\{ gmail: undefined \}\);/
  );
  assert.match(resolve, /if \(gmailReturnVerification !== "connected" && gmailReturnVerification !== "failed"\) return;/);
  assert.match(resolve, /setPendingGmailReturn\(null\);\s*claim\.phase = "terminal";\s*consumeTerminalGmailReturn\(\);/);
  assert.match(
    settings,
    /if \(!result\) \{\s*gmailReturnClaimRef\.current = null;\s*setClaimedReturnResult\(undefined\);\s*setPendingGmailReturn\(null\);\s*return;\s*\}/,
    "observing the cleared query allows a future return with the same result"
  );
  assert.match(
    settings,
    /const returnQueryResult = restaurant \? parseGmailReturnResult\(gmail\) : undefined;\s*const returnAuthority = resolveGmailReturnAuthority\(\{\s*queryResult: returnQueryResult,\s*claimedResult: claimedReturnResult,[\s\S]*?const hubLoadState = returnAuthority\.loadState;/,
    "render-time authority comes from the return boundary, not only from effects"
  );
  assert.match(resolve, /resolveGmailReturnVerification\(\{\s*\.\.\.returnAuthority,/);
  assert.equal(
    settings.match(/setClaimedReturnResult\(/g)?.length,
    2,
    "a restaurant switch must not forget the claim, or an abandoned query would verify forever"
  );
});

test("Gmail unmount retires request, action, and return ownership without updating state", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");
  const lifecycle = sourceBetween(
    settings, "useLayoutEffect(() => {\n    activeRestaurantIdRef.current", "}, [restaurant?.id]);"
  );
  const cleanup = sourceBetween(lifecycle, "return () => {", "\n    };");

  for (const invalidation of [
    /requestIdRef\.current \+= 1;/,
    /actionGenerationRef\.current \+= 1;/,
    /actionLockRef\.current = null;/,
    /activeRestaurantIdRef\.current = null;/,
    /returnReadOwnsFocusRef\.current = false;/,
    /if \(gmailReturnClaimRef\.current\) gmailReturnClaimRef\.current\.retired = true;/
  ]) assert.match(cleanup, invalidation);
  assert.doesNotMatch(cleanup, /\bset[A-Z]\w*\(/);
  const load = sourceBetween(settings, "const load = useCallback(", "}, [restaurant?.id]);");
  assert.match(load, /if \(!restaurant \|\| activeRestaurantIdRef\.current !== restaurant\.id\) return;/);
  assert.match(load, /\} catch \(loadError\) \{\s*if \(requestId !== requestIdRef\.current \|\| activeRestaurantIdRef\.current !== restaurantId\) return;/);
  assert.match(load, /\} finally \{\s*if \(requestId === requestIdRef\.current && activeRestaurantIdRef\.current === restaurantId\) setLoading\(false\);/);
});

test("Gmail mutations retire earlier reads before starting and before applying an authoritative result", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");

  for (const action of ["connect", "disconnect"] as const) {
    const body = sourceBetween(settings, `async function ${action}() {`, "\n  }\n");
    assert.match(
      body,
      new RegExp(`actionLockRef\\.current = "${action}";\\s*requestIdRef\\.current \\+= 1;[\\s\\S]*await ${action}RestaurantGmail\\(restaurantId\\);`),
      `${action} must retire any read that started before the mutation`
    );
    assert.match(
      body,
      /if \(!isCurrentAction\(restaurantId, actionGeneration\)\) return;\s*(?:if \(result\.status === "connected"\) \{\s*)?applyConnectionMutation\(restaurantId,/,
      `${action} may publish an authoritative mutation result only if the action is still current`
    );
  }
  const apply = sourceBetween(settings, "function applyConnectionMutation(", "\n  }\n");
  assert.match(apply, /requestIdRef\.current \+= 1;[\s\S]*setConnection\(nextConnection\);/);
  assert.match(
    apply,
    /if \(claim\?\.phase === "pending" && claim\.value\.restaurantId === restaurantId\) \{\s*setPendingGmailReturn\(null\);\s*claim\.phase = "terminal";\s*consumeTerminalGmailReturn\(\);/,
    "a successful mutation supersedes pending verification without claiming it was a read"
  );
});

test("Gmail renders only synchronous visible notices, behind Retry, and hides an unloaded status card", () => {
  const settings = readFileSync("app/settings/gmail.tsx", "utf8");

  assert.match(
    settings,
    /const visibleNotice = presentGmailNotice\(notice, \{\s*restaurantId: restaurant\?\.id,\s*loadState: hubLoadState,\s*connectionStatus: visibleConnection\?\.status \?\? null,\s*queryResult: returnQueryResult,\s*claimedResult: claimedReturnResult\s*\}\);/
  );
  assert.match(settings, /\{visibleNotice && !hubLoadError \? \(\s*<StatusNotice tone=\{visibleNotice\.tone\} title=\{visibleNotice\.title\} message=\{visibleNotice\.message\}/);
  assert.doesNotMatch(settings, /tone=\{notice\.tone\}|message=\{notice\.message\}/);
  assert.match(
    settings,
    /loading=\{\(loading \|\| hubLoadState === "loading"\) && gmailReturnVerification !== "verifying"\}/,
    "the first switch render must hide the card without hiding the verifying notice"
  );
});
