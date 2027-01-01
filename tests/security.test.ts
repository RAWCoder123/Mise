import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

import { getInitialLoginCredentials, canUseDemoMode, readPublicAppConfig } from "../lib/appConfig";
import { DEMO_DATASET } from "../services/demoData";
import {
  canDeleteRestaurantData,
  canManageRestaurantData,
  canReadRestaurantData,
  canRecordInventoryWaste,
  canUpdateRestaurantProfile
} from "../services/tenantAccess";
import { sanitizeTelemetryProperties } from "../services/telemetry";
import type { RestaurantMembership } from "../types/mise";

function membership(
  restaurantId: string,
  role: RestaurantMembership["role"],
  status: RestaurantMembership["status"] = "active"
): RestaurantMembership {
  return {
    id: `${restaurantId}_${role}`,
    restaurant_id: restaurantId,
    user_id: "user_a",
    role,
    status,
    created_at: "2026-06-21T00:00:00.000Z",
    updated_at: "2026-06-21T00:00:00.000Z"
  };
}

function listFiles(path: string): string[] {
  return readdirSync(path).flatMap((entry) => {
    const next = `${path}/${entry}`;
    return statSync(next).isDirectory() ? listFiles(next) : [next];
  });
}

test("tenant access helper isolates restaurant data by active membership", () => {
  const memberships = [membership("restaurant_a", "owner")];

  assert.equal(canReadRestaurantData(memberships, "restaurant_a"), true);
  assert.equal(canReadRestaurantData(memberships, "restaurant_b"), false);
  assert.equal(canManageRestaurantData(memberships, "restaurant_b"), false);
  assert.equal(canDeleteRestaurantData(memberships, "restaurant_b"), false);
  assert.equal(canReadRestaurantData([], "restaurant_a"), false);
  assert.equal(canReadRestaurantData([membership("restaurant_a", "owner", "disabled")], "restaurant_a"), false);
});

test("tenant role helper keeps staff out of manager edits while allowing waste", () => {
  const staff = [membership("restaurant_a", "staff")];
  const manager = [membership("restaurant_a", "manager")];
  const owner = [membership("restaurant_a", "owner")];
  const admin = [membership("restaurant_a", "admin")];

  assert.equal(canReadRestaurantData(staff, "restaurant_a"), true);
  assert.equal(canManageRestaurantData(staff, "restaurant_a"), false);
  assert.equal(canDeleteRestaurantData(staff, "restaurant_a"), false);
  assert.equal(canRecordInventoryWaste(staff, "restaurant_a"), true);

  assert.equal(canManageRestaurantData(manager, "restaurant_a"), true);
  assert.equal(canDeleteRestaurantData(manager, "restaurant_a"), false);
  assert.equal(canRecordInventoryWaste(manager, "restaurant_a"), true);

  assert.equal(canUpdateRestaurantProfile(owner, "restaurant_a"), true);
  assert.equal(canUpdateRestaurantProfile(admin, "restaurant_a"), true);
  assert.equal(canRecordInventoryWaste(owner, "restaurant_a"), true);
});

test("production mode does not expose demo credentials or demo access", () => {
  const productionConfig = {
    appEnv: "production" as const,
    enableDemoMode: true,
    termsUrl: null,
    privacyUrl: null,
    supportUrl: null
  };
  const credentials = getInitialLoginCredentials(productionConfig);

  assert.equal(canUseDemoMode(productionConfig), false);
  assert.deepEqual(credentials, { email: "", password: "" });
});

test("support URL config accepts only HTTPS and fails closed otherwise", () => {
  const previous = process.env.EXPO_PUBLIC_SUPPORT_URL;

  try {
    process.env.EXPO_PUBLIC_SUPPORT_URL = "https://getmise.app/support";
    assert.equal(readPublicAppConfig().supportUrl, "https://getmise.app/support");

    process.env.EXPO_PUBLIC_SUPPORT_URL = "http://getmise.app/support";
    assert.equal(readPublicAppConfig().supportUrl, null);

    process.env.EXPO_PUBLIC_SUPPORT_URL = "ftp://getmise.app/support";
    assert.equal(readPublicAppConfig().supportUrl, null);

    process.env.EXPO_PUBLIC_SUPPORT_URL = "not-a-url";
    assert.equal(readPublicAppConfig().supportUrl, null);

    delete process.env.EXPO_PUBLIC_SUPPORT_URL;
    assert.equal(readPublicAppConfig().supportUrl, null);
  } finally {
    if (previous === undefined) {
      delete process.env.EXPO_PUBLIC_SUPPORT_URL;
    } else {
      process.env.EXPO_PUBLIC_SUPPORT_URL = previous;
    }
  }
});

test("development builds default to local demo mode unless explicitly disabled", () => {
  const previousAppEnv = process.env.EXPO_PUBLIC_APP_ENV;
  const previousDemoMode = process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE;

  try {
    delete process.env.EXPO_PUBLIC_APP_ENV;
    delete process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE;
    const defaultConfig = readPublicAppConfig();
    assert.equal(defaultConfig.appEnv, "development");
    assert.equal(defaultConfig.enableDemoMode, true);
    assert.equal(canUseDemoMode(defaultConfig), true);
    assert.equal(getInitialLoginCredentials(defaultConfig).email, DEMO_DATASET.user.email);

    process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE = "false";
    const disabledConfig = readPublicAppConfig();
    assert.equal(disabledConfig.enableDemoMode, false);
    assert.equal(canUseDemoMode(disabledConfig), false);
    assert.deepEqual(getInitialLoginCredentials(disabledConfig), { email: "", password: "" });
  } finally {
    if (previousAppEnv === undefined) {
      delete process.env.EXPO_PUBLIC_APP_ENV;
    } else {
      process.env.EXPO_PUBLIC_APP_ENV = previousAppEnv;
    }
    if (previousDemoMode === undefined) {
      delete process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE;
    } else {
      process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE = previousDemoMode;
    }
  }
});

test("terms URL accepts HTTPS only and fails closed otherwise", () => {
  const previous = process.env.EXPO_PUBLIC_TERMS_URL;

  try {
    process.env.EXPO_PUBLIC_TERMS_URL = "https://getmise.app/terms";
    assert.equal(readPublicAppConfig().termsUrl, "https://getmise.app/terms");

    process.env.EXPO_PUBLIC_TERMS_URL = "http://getmise.app/terms";
    assert.equal(readPublicAppConfig().termsUrl, null);

    process.env.EXPO_PUBLIC_TERMS_URL = "ftp://getmise.app/terms";
    assert.equal(readPublicAppConfig().termsUrl, null);

    process.env.EXPO_PUBLIC_TERMS_URL = "not-a-url";
    assert.equal(readPublicAppConfig().termsUrl, null);

    delete process.env.EXPO_PUBLIC_TERMS_URL;
    assert.equal(readPublicAppConfig().termsUrl, null);
  } finally {
    if (previous === undefined) {
      delete process.env.EXPO_PUBLIC_TERMS_URL;
    } else {
      process.env.EXPO_PUBLIC_TERMS_URL = previous;
    }
  }
});

test("privacy URL accepts HTTPS only and fails closed otherwise", () => {
  const previous = process.env.EXPO_PUBLIC_PRIVACY_URL;

  try {
    process.env.EXPO_PUBLIC_PRIVACY_URL = "https://getmise.app/privacy";
    assert.equal(readPublicAppConfig().privacyUrl, "https://getmise.app/privacy");

    process.env.EXPO_PUBLIC_PRIVACY_URL = "http://getmise.app/privacy";
    assert.equal(readPublicAppConfig().privacyUrl, null);

    process.env.EXPO_PUBLIC_PRIVACY_URL = "ftp://getmise.app/privacy";
    assert.equal(readPublicAppConfig().privacyUrl, null);

    process.env.EXPO_PUBLIC_PRIVACY_URL = "not-a-url";
    assert.equal(readPublicAppConfig().privacyUrl, null);

    delete process.env.EXPO_PUBLIC_PRIVACY_URL;
    assert.equal(readPublicAppConfig().privacyUrl, null);
  } finally {
    if (previous === undefined) {
      delete process.env.EXPO_PUBLIC_PRIVACY_URL;
    } else {
      process.env.EXPO_PUBLIC_PRIVACY_URL = previous;
    }
  }
});

test("demo identity and fixture rows stay behind one replaceable data boundary", () => {
  const compatibilitySurface = readFileSync("services/demoData.ts", "utf8");
  const datasetConfig = readFileSync("services/demo/demoDataset.ts", "utf8");
  const fixture = readFileSync("services/demo/replaceableDemoData.ts", "utf8");
  const replacementGuide = readFileSync("services/demo/README.md", "utf8");

  assert.match(compatibilitySurface, /export \* from "\.\/demo\/demoDataset"/);
  assert.match(compatibilitySurface, /export \* from "\.\/demo\/demoSetupData"/);
  assert.match(compatibilitySurface, /export \* from "\.\/demo\/replaceableDemoData"/);
  assert.doesNotMatch(compatibilitySurface, /Chicken thigh|Jasmine rice|Metro Produce Supply/);
  assert.match(datasetConfig, /restaurant:\s*{/);
  assert.equal(DEMO_DATASET.restaurant.name.trim().length > 0, true);
  assert.match(fixture, /DEMO_DATASET\.restaurant\.name/);
  assert.match(fixture, /DEMO_DATASET\.user\.email/);
  assert.match(replacementGuide, /replace the sample/i);

  const activeSources = ["app", "components", "contexts", "lib", "services", "scripts"]
    .flatMap(listFiles)
    .filter((file) => /\.(?:ts|tsx|mjs)$/.test(file))
    .filter((file) => !file.startsWith("services/demo/"));
  const legacyIdentityFiles = activeSources.filter((file) =>
    /Golden China|golden_china|owner@misedemo\.test/i.test(readFileSync(file, "utf8"))
  );

  assert.deepEqual(legacyIdentityFiles, []);

  const productSources = ["app", "components", "contexts", "lib", "services"]
    .flatMap(listFiles)
    .filter((file) => /\.(?:ts|tsx)$/.test(file))
    .filter((file) => !file.startsWith("services/demo/"));
  const fixtureLeakFiles = productSources.filter((file) =>
    /General Tso Chicken|Jasmine rice|Metro Produce Supply|Regional Protein Co\.|Pantry Wholesale/i.test(
      readFileSync(file, "utf8")
    )
  );

  assert.deepEqual(fixtureLeakFiles, []);
});

test("Supabase schema and migration replace broad RLS with membership-scoped policies", () => {
  const schema = readFileSync("supabase/schema.sql", "utf8");
  const migrations = readdirSync("supabase/migrations")
    .filter((file) => file.endsWith(".sql"))
    .map((file) => readFileSync(`supabase/migrations/${file}`, "utf8"))
    .join("\n");
  const combined = `${schema}\n${migrations}`;
  const betaAdmission = readFileSync(
    "supabase/migrations/20260728210609_enforce_invite_only_beta_admission.sql",
    "utf8"
  );

  assert.equal(/\busing\s*\(\s*true\s*\)/i.test(combined), false);
  assert.equal(/\bwith\s+check\s*\(\s*true\s*\)/i.test(combined), false);
  assert.match(combined, /create\s+schema\s+if\s+not\s+exists\s+private/i);
  assert.match(combined, /create\s+or\s+replace\s+function\s+private\.is_restaurant_member/i);
  assert.match(combined, /create\s+or\s+replace\s+function\s+private\.has_restaurant_role/i);
  assert.match(combined, /create\s+or\s+replace\s+function\s+private\.create_restaurant_with_owner/i);
  assert.match(combined, /create\s+or\s+replace\s+function\s+public\.create_restaurant_with_owner/i);
  assert.match(combined, /references\s+auth\.users\(id\)/i);
  assert.match(combined, /private\.is_restaurant_member\(restaurant_id\)/i);
  assert.match(combined, /private\.has_restaurant_role\(restaurant_id,\s*array\['owner',\s*'admin',\s*'manager'\]\)/i);
  assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.is_restaurant_member\(uuid\)\s+from\s+public,\s+anon/i);
  assert.match(
    betaAdmission,
    /revoke\s+all\s+on\s+function\s+public\.create_restaurant_with_owner\(text,\s*text\)\s+from\s+public,\s*anon,\s*authenticated,\s*service_role/i
  );
  assert.match(
    betaAdmission,
    /grant\s+execute\s+on\s+function\s+public\.service_provision_beta_restaurant\(uuid,\s*text,\s*text,\s*uuid\)\s+to\s+service_role/i
  );
  assert.doesNotMatch(combined, /grant\s+select,\s+update\s+on\s+public\.users\s+to\s+authenticated/i);
  const anonGrants = combined.match(/grant\s+[^;]+\s+to\s+anon[^;]*;/gi) ?? [];
  assert.deepEqual(
    anonGrants.map((statement) => statement.replace(/\s+/g, " ").trim()),
    ["grant execute on function public.verify_staging_identity(text) to anon, authenticated;"]
  );
});

test("restaurant operations backbone tables are tenant-scoped through RLS", () => {
  const migration = readFileSync("supabase/migrations/202606210002_restaurant_ops_backbone.sql", "utf8");
  const restaurantTables = [
    "pos_integrations",
    "sales_imports",
    "supplier_items",
    "purchase_orders",
    "ai_insights",
    "audit_logs"
  ];

  restaurantTables.forEach((table) => {
    assert.match(migration, new RegExp(`create\\s+table\\s+if\\s+not\\s+exists\\s+public\\.${table}`, "i"));
    assert.match(migration, new RegExp(`restaurant_id\\s+uuid\\s+not\\s+null\\s+references\\s+public\\.restaurants`, "i"));
    assert.match(migration, new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, "i"));
  });

  assert.match(migration, /private\.is_restaurant_member\(restaurant_id\)/i);
  assert.match(migration, /private\.has_restaurant_role\(restaurant_id,\s*array\['owner',\s*'admin',\s*'manager'\]\)/i);
  assert.match(migration, /grant\s+select,\s+insert\s+on\s+public\.audit_logs\s+to\s+authenticated/i);
});

test("beta hardening migration closes profile, tenant reference, and audit forgery gaps", () => {
  const migration = readFileSync("supabase/migrations/202606220001_security_tenant_integrity.sql", "utf8");

  assert.match(migration, /revoke\s+update\s+on\s+public\.users\s+from\s+authenticated/i);
  assert.match(migration, /grant\s+update\s*\(\s*name\s*\)\s+on\s+public\.users\s+to\s+authenticated/i);
  assert.match(migration, /Do not use for authorization/i);

  assert.match(migration, /inventory_items_restaurant_id_id_key/i);
  assert.match(migration, /pos_integrations_restaurant_id_id_key/i);
  assert.match(
    migration,
    /menu_item_ingredients_inventory_item_tenant_fkey[\s\S]*foreign\s+key\s*\(\s*restaurant_id,\s*inventory_item_id\s*\)[\s\S]*references\s+public\.inventory_items\s*\(\s*restaurant_id,\s*id\s*\)/i
  );
  assert.match(
    migration,
    /purchase_recommendations_inventory_item_tenant_fkey[\s\S]*foreign\s+key\s*\(\s*restaurant_id,\s*inventory_item_id\s*\)[\s\S]*references\s+public\.inventory_items\s*\(\s*restaurant_id,\s*id\s*\)/i
  );
  assert.match(
    migration,
    /sales_imports_pos_integration_tenant_fkey[\s\S]*foreign\s+key\s*\(\s*restaurant_id,\s*pos_integration_id\s*\)[\s\S]*references\s+public\.pos_integrations\s*\(\s*restaurant_id,\s*id\s*\)/i
  );

  assert.match(migration, /Non-secret provider settings only/i);
  assert.match(migration, /alter\s+table\s+public\.audit_logs[\s\S]*alter\s+column\s+actor_user_id\s+set\s+default\s+auth\.uid\(\)/i);
  assert.match(migration, /revoke\s+update,\s+delete\s+on\s+public\.audit_logs\s+from\s+authenticated/i);
  assert.match(migration, /actor_user_id\s+=\s+auth\.uid\(\)/i);
});

test("audit client API uses the fixed-semantic setup RPC and does not accept caller-controlled actor_user_id", () => {
  const contracts = readFileSync("services/repositories/repositoryContracts.ts", "utf8");
  const demoRepository = readFileSync("services/repositories/demoRepository.ts", "utf8");
  const hostedRepository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const allRepositorySources = contracts + demoRepository + hostedRepository;

  assert.match(contracts, /export\s+type\s+AuditLogInput\s*=\s*Pick<AuditLog,\s*"restaurant_id"\s*\|\s*"action"\s*\|\s*"entity_table">/i);
  assert.doesNotMatch(allRepositorySources, /type\s+AuditLogInput\s*=\s*Omit<AuditLog,[^;]*actor_user_id/i);
  assert.match(demoRepository, /actor_user_id:\s*DEMO_USER_ID/i);
  assert.match(hostedRepository, /rpc\("record_setup_completion_audit"/i);
  assert.doesNotMatch(allRepositorySources, /from\("audit_logs"\)\.insert\(input\)/i);
  assert.doesNotMatch(allRepositorySources, /actor_user_id:\s*input\.actor_user_id|actor_user_id\s*=\s*input\.actor_user_id/i);
});

test("email scaffolding is tenant-scoped and keeps Gmail tokens out of client-readable tables", () => {
  const migration = readFileSync("supabase/migrations/20260622053735_email_scaffolding.sql", "utf8");
  const clientFiles = ["app", "components", "services", "lib"]
    .flatMap(listFiles)
    .filter((file) => /\.(ts|tsx|js)$/.test(file))
    .map((file) => readFileSync(file, "utf8"));

  assert.match(migration, /create\s+table\s+if\s+not\s+exists\s+public\.restaurant_email_connections/i);
  assert.match(migration, /create\s+table\s+if\s+not\s+exists\s+public\.supplier_recipients/i);
  assert.match(migration, /restaurant_id\s+uuid\s+not\s+null\s+references\s+public\.restaurants/i);
  assert.match(migration, /alter\s+table\s+public\.restaurant_email_connections\s+enable\s+row\s+level\s+security/i);
  assert.match(migration, /alter\s+table\s+public\.supplier_recipients\s+enable\s+row\s+level\s+security/i);
  assert.match(migration, /private\.is_restaurant_member\(restaurant_id\)/i);
  assert.match(migration, /private\.has_restaurant_role\(restaurant_id,\s*array\['owner',\s*'admin'\]\)/i);
  assert.match(migration, /Never store Gmail OAuth tokens/i);
  assert.doesNotMatch(migration, /refresh_token\s+text|access_token\s+text|client_secret\s+text/i);
  assert.equal(clientFiles.some((contents) => /GMAIL_REFRESH_TOKEN|GMAIL_ACCESS_TOKEN|GOOGLE_CLIENT_SECRET/i.test(contents)), false);
});

test("setup keeps file imports disabled and persists no raw attachment content", () => {
  const setupScreen = readFileSync("app/(auth)/setup.tsx", "utf8");
  const packageJson = readFileSync("package.json", "utf8");

  assert.match(setupScreen, /attachments:\s*\[\]/i);
  assert.match(setupScreen, /attachment_count:\s*0/i);
  assert.doesNotMatch(setupScreen, /EXPO_PUBLIC_.*(OPENAI|GMAIL|GOOGLE|OCR|TOKEN|SECRET)/i);
  assert.doesNotMatch(packageJson, /expo-image-picker|expo-document-picker/i);
});

test("setup attachment migration is tenant-scoped and metadata-only", () => {
  const migration = readFileSync("supabase/migrations/20260623001301_setup_persistence_observability.sql", "utf8");

  assert.match(migration, /create\s+table\s+if\s+not\s+exists\s+public\.setup_attachments/i);
  assert.match(migration, /restaurant_id\s+uuid\s+not\s+null\s+references\s+public\.restaurants/i);
  assert.match(migration, /metadata\s+jsonb\s+not\s+null\s+default\s+'\{\}'::jsonb/i);
  assert.match(migration, /alter\s+table\s+public\.setup_attachments\s+enable\s+row\s+level\s+security/i);
  assert.match(migration, /private\.is_restaurant_member\(restaurant_id\)/i);
  assert.match(migration, /private\.has_restaurant_role\(restaurant_id,\s*array\['owner',\s*'admin',\s*'manager'\]\)/i);
  assert.match(migration, /created_by\s+=\s+auth\.uid\(\)/i);
  assert.match(migration, /grant\s+select,\s+insert,\s+update,\s+delete\s+on\s+public\.setup_attachments\s+to\s+authenticated/i);
  assert.match(migration, /Do not store raw screenshots, file contents, OCR output/i);
  assert.doesNotMatch(migration, /access_token\s+text|refresh_token\s+text|client_secret\s+text/i);
});

test("tenant setup completion uses one bounded replay-safe database workflow", () => {
  const setupWorkflow = readFileSync("services/application/setup.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const migration = readFileSync("supabase/migrations/20260714183310_secure_operational_workflows.sql", "utf8");
  const snapshotCall = setupWorkflow.match(/saveRestaurantSetupSnapshot\([\s\S]*?skippedRecipeIngredients\s*\n\s*\}\);/)?.[0] ?? "";

  assert.ok(snapshotCall);
  assert.match(snapshotCall, /source_record_id:\s*sale\.id/i);
  assert.match(snapshotCall, /client_reference_id:\s*attachment\.id/i);
  assert.doesNotMatch(setupWorkflow, /await\s+repository\.(?:upsertInventoryItem|createPosSale|upsertSupplierRecipient|createSetupAttachment)\(/i);
  assert.match(repository, /action:\s*"save_setup"/i);
  assert.match(repository, /functions\.invoke\("operational-workflows"/i);
  assert.match(migration, /restaurant_signal_state/i);
  assert.match(migration, /service_mark_operational_signals_pending/i);
  assert.match(migration, /p_complete_setup/i);
  assert.match(migration, /signals_revision[\s\S]*'setup_completed'/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.replace_operational_signals[\s\S]*authenticated/i);
});

test("inventory policy edits regenerate guidance while on-hand changes require ledger evidence", () => {
  const inventoryWorkflow = readFileSync("services/application/inventory.ts", "utf8");
  const validation = readFileSync("services/miseValidation.ts", "utf8");
  const edgeWorkflow = readFileSync("supabase/functions/operational-workflows/index.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const migration = readFileSync("supabase/migrations/20260714183310_secure_operational_workflows.sql", "utf8");
  const policyOnlyMigration = readFileSync(
    "supabase/migrations/20260810130000_service_inventory_policy_only_patches.sql",
    "utf8"
  );
  const durableSupplierMigration = readFileSync(
    "supabase/migrations/20260824034152_mise_003c_durable_supplier_identity.sql",
    "utf8"
  );
  const projectionMigration = readFileSync(
    "supabase/migrations/20260727203458_inventory_event_projection_authority.sql",
    "utf8"
  );
  const updateWorkflow = inventoryWorkflow.match(/export\s+async\s+function\s+updateInventoryItem[\s\S]*?\n\}/)?.[0] ?? "";

  assert.match(validation, /patch\.current_quantity[\s\S]*remain auditable/i);
  assert.match(
    edgeWorkflow,
/new Set\(\[\s*"par_level",\s*"reorder_threshold",\s*"lead_time_days",\s*"minimum_order_quantity",\s*"shelf_life_days",\s*"safety_stock"\s*\]\)/i
  );
  assert.doesNotMatch(edgeWorkflow, /new Set\([^\n]+supplier_name/i);
  assert.match(updateWorkflow, /fetchAnchoredPlanningData[\s\S]*fetchRecommendationHistory/i);
  assert.match(updateWorkflow, /buildRecommendationInserts[\s\S]*buildInsightsFromData/i);
  assert.match(updateWorkflow, /updateInventoryItemAndSignals\([\s\S]*existing\.last_updated/i);
  assert.doesNotMatch(updateWorkflow, /repository\.updateInventoryItem\(/i);
  assert.match(repository, /action:\s*"update_inventory"/i);
  assert.match(repository, /functions\.invoke\("operational-workflows"/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+private\.service_update_inventory_and_signals/i);
  assert.match(migration, /planning_revision[\s\S]*p_expected_revision/i);
  assert.match(migration, /update\s+public\.inventory_items[\s\S]*commit_operational_signals/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.update_inventory_item_and_signals[\s\S]*authenticated/i);
  assert.match(
    policyOnlyMigration,
    /safe_patch\s*-\s*array\['par_level',\s*'reorder_threshold',\s*'supplier_name'\]/i
  );
  assert.match(
    policyOnlyMigration,
    /set\s+par_level\s*=\s*item_row\.par_level[\s\S]*reorder_threshold\s*=\s*item_row\.reorder_threshold[\s\S]*supplier_name\s*=\s*item_row\.supplier_name/i
  );
  assert.doesNotMatch(
    policyOnlyMigration,
    /set\s+current_quantity\s*=\s*item_row\.current_quantity/i
  );
  assert.match(policyOnlyMigration, /On-hand quantity changes must use record_inventory_event/i);
  assert.match(
    durableSupplierMigration,
    /safe_patch\s*-\s*array\['par_level',\s*'reorder_threshold'\]/i
  );
  assert.doesNotMatch(
    durableSupplierMigration,
    /safe_patch\s*-\s*array\[[^\]]*'supplier_name'/i
  );
  assert.match(projectionMigration, /after insert on public\.inventory_events/i);
});

test("inventory item create is service-owned with durable supplier and opening ledger count", () => {
  const inventoryWorkflow = readFileSync("services/application/inventory.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const demoRepository = readFileSync("services/repositories/demoRepository.ts", "utf8");
  const edge = readFileSync("supabase/functions/operational-workflows/index.ts", "utf8");
  const migration = readFileSync("supabase/migrations/20261211850000_create_inventory_item.sql", "utf8");
  const list = readFileSync("app/(tabs)/inventory.tsx", "utf8");
  const createScreen = readFileSync("app/inventory/new.tsx", "utf8");
  const createWorkflow =
    inventoryWorkflow.match(/export\s+async\s+function\s+createInventoryItem[\s\S]*?\n\}/)?.[0] ?? "";

  assert.match(createWorkflow, /requireInventoryItemCreateInput/);
  assert.match(createWorkflow, /planInventoryItemCreate/);
  assert.match(createWorkflow, /assertInventoryItemCreateCapacity/);
  assert.match(createWorkflow, /findDuplicateInventoryItemName/);
  assert.match(createWorkflow, /createInventoryItemAndSignals/);
  assert.match(createWorkflow, /supplier_id:\s*planned\.supplier_id/);
  assert.match(repository, /action:\s*"create_inventory_item"/i);
  assert.match(demoRepository, /async createInventoryItemAndSignals/);
  assert.match(demoRepository, /source:\s*"create_inventory_item"/);
  assert.match(edge, /"create_inventory_item"/);
  assert.match(edge, /service_create_inventory_item_and_signals/);
  assert.match(edge, /inventory_item_created/);
  assert.match(edge, /supplier_id: requireUuid\(item\.supplier_id/);
  assert.doesNotMatch(
    edge.match(/function requireInventoryCreate[\s\S]*?\n\}/)?.[0] ?? "",
    /supplier_name/
  );
  assert.match(migration, /create\s+or\s+replace\s+function\s+private\.service_create_inventory_item_and_signals/i);
  assert.match(migration, /insert into public\.inventory_events/i);
  assert.match(migration, /source,\s*[\s\S]*'create_inventory_item'/i);
  assert.match(migration, /event_type,\s*[\s\S]*'count'/i);
  assert.doesNotMatch(migration, /inventory_movements/i);
  assert.match(migration, /lock_supplier_authority/i);
  assert.match(
    migration,
    /revoke\s+all\s+on\s+function\s+public\.service_create_inventory_item_and_signals[\s\S]*authenticated/i
  );
  assert.match(
    migration,
    /grant\s+execute\s+on\s+function\s+public\.service_create_inventory_item_and_signals[\s\S]*service_role/i
  );
  assert.match(list, /inventory\/new/);
  assert.match(createScreen, /createInventoryItem/);
  assert.match(createScreen, /createSupplier/);
  assert.match(createScreen, /supplier_id/);
});

test("recipe baseline edits and regenerated guidance commit through one optimistic workflow", () => {
  const inventoryWorkflow = readFileSync("services/application/inventory.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const migration = readFileSync("supabase/migrations/20260714183310_secure_operational_workflows.sql", "utf8");

  assert.match(inventoryWorkflow, /updateRecipeBaselineIngredient[\s\S]*saveRecipeMappingAndSignals/i);
  assert.match(inventoryWorkflow, /addRecipeBaselineIngredient[\s\S]*saveRecipeMappingAndSignals/i);
  assert.doesNotMatch(inventoryWorkflow, /repository\.(?:updateMenuItemIngredientQuantity|upsertMenuItemIngredient)\(/i);
  assert.match(repository, /action:\s*"upsert_recipe"/i);
  assert.match(repository, /functions\.invoke\("operational-workflows"/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+private\.service_save_recipe_and_signals/i);
  assert.match(migration, /planning_revision[\s\S]*p_expected_revision/i);
  assert.match(migration, /menu_item_ingredients[\s\S]*commit_operational_signals/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.save_recipe_mapping_and_signals[\s\S]*authenticated/i);
});

test("recipe baseline unlink removes live mappings through the manager-owned workflow", () => {
  const inventoryWorkflow = readFileSync("services/application/inventory.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const edge = readFileSync("supabase/functions/operational-workflows/index.ts", "utf8");
  const migration = readFileSync("supabase/migrations/20260826120000_delete_recipe_mapping.sql", "utf8");
  const screen = readFileSync("app/settings/recipes.tsx", "utf8");
  const catalog = readFileSync("i18n/catalog.ts", "utf8");
  const databaseTests = readFileSync("supabase/tests/database/tenant_isolation.test.sql", "utf8");
  const deleteWorkflow =
    inventoryWorkflow.match(/export\s+async\s+function\s+deleteRecipeBaselineIngredient[\s\S]*?\n\}/)?.[0] ?? "";
  const staffOperationalActions =
    edge.match(/const staffOperationalActions = new Set<OperationalAction>\(\[([\s\S]*?)\]\);/)?.[1] ?? "";

  assert.match(deleteWorkflow, /deleteRecipeMappingAndSignals/);
  assert.match(deleteWorkflow, /filter\(\(mapping\) => mapping\.id !== mappingId\)/);
  assert.match(repository, /action:\s*"delete_recipe"/i);
  assert.match(repository, /deleteRecipeMappingAndSignals/);
  assert.match(edge, /"delete_recipe"/);
  assert.match(edge, /service_delete_recipe_and_signals/);
  assert.match(edge, /recipe_baseline_deleted/);
  assert.doesNotMatch(staffOperationalActions, /"delete_recipe"/);
  assert.match(migration, /create\s+or\s+replace\s+function\s+private\.service_delete_recipe_and_signals/i);
  assert.match(
    migration,
    /actor_has_restaurant_role\([\s\S]*array\['owner', 'admin', 'manager'\]/i
  );
  assert.match(migration, /delete from public\.menu_item_ingredients/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.service_delete_recipe_and_signals[\s\S]*authenticated/i);
  assert.match(migration, /grant\s+execute\s+on\s+function\s+public\.service_delete_recipe_and_signals[\s\S]*service_role/i);
  assert.match(migration, /Historical inventory movements are retained/i);
  assert.match(screen, /deleteRecipeBaselineIngredient/);
  assert.match(screen, /recipes\.unlink\.confirmTitle/);
  assert.match(screen, /onUnlink/);
  assert.match(catalog, /"recipes\.action\.unlink"/);
  assert.match(catalog, /"recipes\.notice\.unlinked"/);
  assert.match(databaseTests, /trusted workflow unlinks a recipe mapping without rewriting historical consumption/i);
  assert.doesNotMatch(inventoryWorkflow, /\.from\("menu_item_ingredients"\)\.delete\(/i);
});

test("Supabase repository keeps demo seed and reset local-only", () => {
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const supabaseRepository = repository.match(/function createSupabaseRepository\(\): MiseRepository \{[\s\S]*$/)?.[0] ?? "";
  const loadDemoBlock = supabaseRepository.match(/async loadDemoPOSData\([\s\S]*?\n    \},/)?.[0] ?? "";
  const resetDemoBlock = supabaseRepository.match(/async resetDemoData\([\s\S]*?\n    \},/)?.[0] ?? "";

  assert.match(loadDemoBlock, /Demo POS seeding is local-only/i);
  assert.match(resetDemoBlock, /Demo reset is local-only/i);
  assert.doesNotMatch(loadDemoBlock, /\.delete\(|\.upsert\(|\.insert\(/i);
  assert.doesNotMatch(resetDemoBlock, /loadDemoPOSData|\.delete\(|\.upsert\(|\.insert\(/i);
});

test("supplier draft undo cleanup is tenant-scoped", () => {
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const orderWorkflow = readFileSync("services/application/orders.ts", "utf8");
  const workflowMigration = readFileSync(
    "supabase/migrations/20260824034152_mise_003c_durable_supplier_identity.sql",
    "utf8"
  );
  const undoBlock = repository.match(
    /async undoPurchaseRecommendationAction\([\s\S]*?\n    \},/
  )?.[0] ?? "";

  assert.match(undoBlock, /client\.rpc\("undo_purchase_recommendation_action"/i);
  assert.doesNotMatch(undoBlock, /\.from\("supplier_orders"\)|\.delete\(\)/i);
  assert.match(orderWorkflow, /undoPurchaseRecommendationAction/i);
  assert.match(orderWorkflow, /repository\.undoPurchaseRecommendationAction/i);
  assert.match(workflowMigration, /create or replace function public\.undo_purchase_recommendation_action/i);
  assert.match(workflowMigration, /recommendation_row\.supplier_id/i);
  assert.doesNotMatch(orderWorkflow, /actor_user_id/i);
});

test("Edge Functions validate contracts, sanitize metadata, and audit attempts", () => {
  const shared = readFileSync("supabase/functions/_shared/mise.ts", "utf8");
  const syncPos = readFileSync("supabase/functions/sync-pos-sales/index.ts", "utf8");
  const aiInsights = readFileSync("supabase/functions/generate-ai-insights/index.ts", "utf8");
  const linkGmail = readFileSync("supabase/functions/link-gmail/index.ts", "utf8");
  const sendEmail = readFileSync("supabase/functions/send-supplier-email/index.ts", "utf8");

  assert.match(shared, /export\s+function\s+requireUuid/i);
  assert.match(shared, /export\s+function\s+requireIsoDateString/i);
  assert.match(shared, /export\s+function\s+requireEnum/i);
  assert.match(shared, /export\s+function\s+safeFunctionMetadata/i);
  assert.match(shared, /export\s+async\s+function\s+reserveFunctionInvocation/i);
  assert.match(shared, /export\s+function\s+firewallBlockedResponse/i);
  assert.match(shared, /export\s+async\s+function\s+recordFunctionSecurityEvent/i);
  assert.match(shared, /export\s+async\s+function\s+recordFunctionAuditLog/i);
  assert.match(shared, /rpc\("reserve_edge_function_invocation"/i);
  assert.match(shared, /rpc\("record_edge_function_security_event"/i);
  assert.match(shared, /rpc\("service_record_edge_audit_log"[\s\S]*p_metadata:\s*safeFunctionMetadata\(metadata\)/i);
  assert.doesNotMatch(shared, /securitySupabase\.from\("audit_logs"\)\.insert/i);
  assert.doesNotMatch(shared, /actor_user_id:\s*user|actor_user_id:\s*input/i);

  [syncPos, aiInsights, linkGmail, sendEmail].forEach((source) => {
    assert.match(source, /reserveFunctionInvocation\(/i);
    assert.match(source, /firewallBlockedResponse\(reservation\)/i);
  });

  assert.match(syncPos, /requireUuid\(body\.restaurantId,\s*"restaurantId"\)/i);
  assert.match(syncPos, /requireEnum\(body\.provider,\s*"provider"/i);
  assert.match(syncPos, /requireIsoDateString\(body\.from,\s*"from"\)/i);
  assert.match(syncPos, /recordFunctionAuditLog\([\s\S]*"pos_sync_requested"/i);
  assert.match(syncPos, /recordFunctionSecurityEvent\([\s\S]*"pos_sync_blocked"/i);
  assert.match(syncPos, /"provider_not_enabled"/i);
  assert.match(syncPos, /"server_configuration_required"/i);
  assert.doesNotMatch(syncPos, /\.from\("sales_imports"\)[\s\S]*\.(?:insert|upsert)\(/i);
  assert.doesNotMatch(syncPos, /status:\s*"queued"/i);
  assert.doesNotMatch(syncPos, /missingSecret|missingSecret:\s*requiredSecretName/i);

  assert.match(aiInsights, /requireUuid\(body\.restaurantId,\s*"restaurantId"\)/i);
  assert.match(aiInsights, /recordFunctionAuditLog\([\s\S]*"ai_insight_generation_requested"/i);
  assert.match(aiInsights, /recordFunctionSecurityEvent\([\s\S]*"ai_insight_generation_blocked"/i);
  assert.doesNotMatch(aiInsights, /service_create_rules_engine_ai_insight/i);
  assert.doesNotMatch(aiInsights, /\.from\("ai_insights"\)[\s\S]*\.insert\(/i);
  assert.doesNotMatch(aiInsights, /generated_placeholder|ready_not_executed/i);
  assert.match(linkGmail, /requireUuid\(body\.restaurantId,\s*"restaurantId"\)/i);
  assert.match(linkGmail, /recordFunctionAuditLog\([\s\S]*"gmail_link_started"/i);
  assert.doesNotMatch(linkGmail, /missing_google_oauth_secrets/i);
  assert.match(sendEmail, /requireUuid\(body\.restaurantId,\s*"restaurantId"\)/i);
  assert.match(sendEmail, /requireUuid\(body\.orderId,\s*"orderId"\)/i);
  assert.match(sendEmail, /recordFunctionAuditLog\([\s\S]*"supplier_email_prepare_requested"/i);
  assert.match(sendEmail, /recordFunctionSecurityEvent\([\s\S]*"supplier_email_prepared"/i);
});

test("Edge Function firewall migration rate-limits sensitive server workflows", () => {
  const migration = readFileSync("supabase/migrations/20260627053512_edge_function_firewall.sql", "utf8");

  assert.match(migration, /create\s+table\s+if\s+not\s+exists\s+private\.edge_function_security_events/i);
  assert.match(migration, /alter\s+table\s+private\.edge_function_security_events\s+enable\s+row\s+level\s+security/i);
  assert.match(migration, /revoke\s+all\s+on\s+table\s+private\.edge_function_security_events\s+from\s+public,\s+anon,\s+authenticated/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.reserve_edge_function_invocation/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.record_edge_function_security_event/i);
  assert.match(migration, /private\.has_restaurant_role\(target_restaurant_id,\s*current_policy\.allowed_roles\)/i);
  assert.match(migration, /private\.is_restaurant_member\(target_restaurant_id\)/i);
  assert.match(migration, /'sync-pos-sales',\s*8,\s*60,\s*array\['owner',\s*'admin',\s*'manager'\]/i);
  assert.match(migration, /'link-gmail',\s*4,\s*300,\s*array\['owner',\s*'admin'\]/i);
  assert.match(migration, /'rate_limited'/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.reserve_edge_function_invocation\(uuid,\s*text,\s*text,\s*jsonb\)\s+from\s+public,\s+anon/i);
  assert.match(migration, /grant\s+execute\s+on\s+function\s+public\.reserve_edge_function_invocation\(uuid,\s*text,\s*text,\s*jsonb\)\s+to\s+authenticated/i);
});

test("workflow authority hardening removes direct writes and makes Edge telemetry reservation-bound", () => {
  const migration = readFileSync("supabase/migrations/20260713100023_harden_workflow_authority.sql", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const shared = readFileSync("supabase/functions/_shared/mise.ts", "utf8");
  const operationalMigration = readFileSync("supabase/migrations/20260714183310_secure_operational_workflows.sql", "utf8");

  for (const table of ["purchase_recommendations", "supplier_orders", "insights", "audit_logs"]) {
    assert.match(
      migration,
      new RegExp(`revoke\\s+insert,\\s*update,\\s*delete\\s+on\\s+public\\.${table}\\s+from\\s+authenticated`, "i")
    );
  }
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.create_pending_purchase_recommendation/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.replace_pending_purchase_recommendations/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.replace_operational_insights/i);
  assert.match(migration, /create\s+or\s+replace\s+function\s+public\.record_setup_completion_audit/i);
  assert.match(migration, /recommended_quantity\s*>\s*0[\s\S]*recommended_quantity\s*<=\s*1000000/i);
  assert.match(migration, /pg_advisory_xact_lock[\s\S]*p_actor_user_id/i);
  assert.match(migration, /reservation_id[\s\S]*unique\s+index/i);
  assert.match(migration, /grant\s+execute[\s\S]*reserve_edge_function_invocation\(uuid,\s*uuid,\s*text,\s*text,\s*jsonb\)\s+to\s+service_role/i);
  assert.match(migration, /revoke\s+all[\s\S]*reserve_edge_function_invocation\(uuid,\s*uuid,\s*text,\s*text,\s*jsonb\)[\s\S]*authenticated/i);

  assert.match(repository, /rpc\("create_pending_purchase_recommendation"/i);
  assert.doesNotMatch(repository, /rpc\("replace_pending_purchase_recommendations"/i);
  assert.doesNotMatch(repository, /rpc\("replace_operational_insights"/i);
  assert.match(repository, /functions\.invoke\("operational-workflows"/i);
  assert.match(operationalMigration, /generation_source[\s\S]*mise_rules/i);
  assert.match(operationalMigration, /revoke\s+all[\s\S]*replace_pending_purchase_recommendations[\s\S]*authenticated/i);
  assert.doesNotMatch(repository, /from\("purchase_recommendations"\)\.insert\(inserts\)/i);
  assert.match(shared, /SUPABASE_SERVICE_ROLE_KEY/i);
  assert.match(shared, /p_reservation_id:\s*reservationId/i);
});

test("operational constraints keep public tables structured and token-free", () => {
  const migration = readFileSync("supabase/migrations/20260625212050_operational_constraints.sql", "utf8");

  assert.match(migration, /inventory_items_operational_values_check/i);
  assert.match(migration, /purchase_recommendations_operational_values_check/i);
  assert.match(migration, /supplier_orders_operational_values_check/i);
  assert.match(migration, /pos_integrations_public_settings_no_secret_keys_check/i);
  assert.match(migration, /sales_imports_public_metadata_no_secret_keys_check/i);
  assert.match(migration, /setup_attachments_metadata_only_check/i);
  assert.match(migration, /metadata->>'storage_status'\s*=\s*'metadata_only'/i);
  assert.match(migration, /not\s+\(metadata\s+\?\|\s+array\[/i);
});

test("direct detail routes render fallback states instead of indefinite loading", () => {
  const inventoryDetail = readFileSync("app/inventory/[id].tsx", "utf8");
  const orderDetail = readFileSync("app/orders/[id].tsx", "utf8");

  assert.match(inventoryDetail, /if\s*\(\s*!restaurant\s*\|\|\s*!id\s*\)\s*\{[\s\S]*setLoading\(false\)/i);
  assert.match(orderDetail, /if\s*\(\s*!restaurant\s*\|\|\s*!id\s*\)\s*\{[\s\S]*setLoading\(false\)/i);
  assert.doesNotMatch(inventoryDetail, /if\s*\(\s*!restaurant\s*\|\|\s*!id\s*\)\s*return;/i);
  assert.doesNotMatch(orderDetail, /if\s*\(\s*!restaurant\s*\|\|\s*!id\s*\)\s*return;/i);
});

test("telemetry helper redacts secret-like properties before sending", () => {
  const sanitized = sanitizeTelemetryProperties({
    restaurant_id: "restaurant_a",
    action: "setup_completed",
    gmail_refresh_token: "should-not-leave-client",
    nested: {
      authorization: "Bearer secret",
      count: 2
    }
  });

  assert.equal(sanitized.restaurant_id, "restaurant_a");
  assert.equal(sanitized.gmail_refresh_token, "[redacted]");
  assert.deepEqual(sanitized.nested, {
    authorization: "[redacted]",
    count: 2
  });
});

test("public schema does not hold privileged security definer helpers", () => {
  const schema = readFileSync("supabase/schema.sql", "utf8");
  const publicFunctionBlocks = [...schema.matchAll(/create\s+or\s+replace\s+function\s+public\.[\s\S]*?\$\$;/gi)].map(
    (match) => match[0]
  );

  assert.ok(publicFunctionBlocks.length > 0);
  assert.equal(publicFunctionBlocks.some((block) => /security\s+definer/i.test(block)), false);
});

test("package exposes private-beta backend security gates", () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
  const scripts = packageJson.scripts as Record<string, string>;
  const script = (name: string): string => {
    const value = scripts[name];
    if (typeof value !== "string") {
      throw new Error(`Missing package script: ${name}`);
    }
    return value;
  };

  assert.match(script("security:backend"), /scripts\/security-backend\.mjs/);
  assert.match(script("supabase:test"), /scripts\/supabase-local-test\.mjs/);
  assert.equal(script("doctor"), "expo-doctor");
  assert.match(script("verify:private-beta-security:local"), /security:backend/);
  assert.match(script("verify:private-beta-security:local"), /supabase:test/);
  assert.match(script("verify:private-beta-security:local"), /doctor/);
  assert.match(script("verify:private-beta-security:local"), /qa:routes/);
  assert.match(script("verify:private-beta-security:local"), /qa:interactions/);
  assert.match(script("verify:private-beta-security:hosted"), /verify-hosted-security\.mjs/);
  assert.match(script("verify:private-beta-security"), /verify-private-beta-security\.mjs/);
  assert.match(script("staging:seed"), /staging-seed\.mjs/);
  assert.match(script("staging:service-rpc"), /staging-service-rpc-check\.mjs/);
  assert.match(script("staging:edge-concurrency"), /staging-edge-concurrency\.mjs/);
  assert.match(script("staging:client-race"), /staging-client-race\.mjs/);
  assert.match(script("verify:beta"), /security:backend/);
  assert.match(script("verify:beta"), /doctor/);
  assert.match(script("verify:beta"), /qa:interactions/);
  assert.match(script("demo:ready"), /security:backend/);
  assert.match(script("demo:ready"), /doctor/);
  assert.match(script("demo:ready"), /qa:interactions/);
  assert.match(script("verify:paid-product"), /verify:private-beta-security/);

  assert.equal(packageJson.dependencies.expo, "~56.0.20");
  assert.equal(packageJson.dependencies["expo-router"], "~56.2.19");
  assert.equal(packageJson.dependencies["expo-constants"], "~56.0.22");
  assert.equal(packageJson.dependencies["expo-linking"], "~56.0.17");
  assert.equal(packageJson.dependencies["expo-splash-screen"], "~56.0.14");
  assert.equal(packageJson.devDependencies["expo-doctor"], "1.20.1");

  const localDatabaseGate = readFileSync("scripts/supabase-local-test.mjs", "utf8");
  assert.match(localDatabaseGate, /minimalChildEnv/);
  assert.match(localDatabaseGate, /\["db", "start"\]/);
  assert.match(localDatabaseGate, /\["db", "reset"\]/);
  assert.match(localDatabaseGate, /\["db", "advisors", "--local", "--type", "security", "--fail-on", "error"\]/);
  assert.match(localDatabaseGate, /mkdtempSync\(join\(tmpdir\(\)/);
  assert.doesNotMatch(localDatabaseGate, /SUPABASE_STAGING_SECRET_KEY|MISE_STAGING_SEED_PASSWORD/);
});

test("protected CircleCI closure enforces the complete local gate before staging", () => {
  const config = readFileSync(".circleci/config.yml", "utf8");

  assert.match(config, /cimg\/node:22\.13-browsers/);
  assert.match(config, /browser-tools: circleci\/browser-tools@2\.4\.2/);
  assert.equal(config.match(/browser-tools\/install_chrome/g)?.length, 2);
  for (const command of [
    "npm run typecheck",
    "npm test",
    "npm audit --audit-level=high",
    "npm run doctor",
    "npm run design:static",
    "npm run qa:routes",
    "npm run qa:interactions",
    "npm run security:backend",
    "npm run supabase:test",
    "npm run verify:private-beta-security:hosted"
  ]) {
    assert.match(config, new RegExp(command.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(config, /context: mise-staging-security/);
  assert.match(config, /requires:\s*\n\s*- verify\s*\n\s*- db_security/);
  assert.match(config, /branches:\s*\n\s*only: main/);
});

test("Expo release config uses the supported splash plugin and mobile QA discovers Linux Chrome", () => {
  const appConfig = JSON.parse(readFileSync("app.json", "utf8"));
  const expo = appConfig.expo as Record<string, unknown> & { plugins: unknown[] };
  const splashRegistration = expo.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen"
  );

  assert.equal(Object.hasOwn(expo, "newArchEnabled"), false);
  assert.equal(Object.hasOwn(expo, "splash"), false);
  assert.deepEqual(splashRegistration, [
    "expo-splash-screen",
    {
      image: "./assets/splash-icon.png",
      imageWidth: 200,
      resizeMode: "contain",
      backgroundColor: "#F7F3ED"
    }
  ]);

  const mobileQa = readFileSync("scripts/mobile-layout-smoke.mjs", "utf8");
  assert.match(mobileQa, /process\.env\.CHROME_PATH/);
  assert.match(mobileQa, /\/usr\/bin\/google-chrome/);
  assert.match(mobileQa, /\/usr\/bin\/chromium/);
  assert.match(mobileQa, /install Chrome\/Chromium before running mobile QA/);
});

function restaurantOwnedTablesFromGate(script: string): string[] {
  const block = script.match(/const restaurantOwnedTables = new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? "";
  return [...block.matchAll(/"([a-z_]+)"/g)].map((match) => match[1]!).sort();
}

test("static and backend security gates share one restaurant-owned table inventory", () => {
  const staticGate = readFileSync("scripts/security-static.mjs", "utf8");
  const backendGate = readFileSync("scripts/security-backend.mjs", "utf8");
  const staticOwned = restaurantOwnedTablesFromGate(staticGate);
  const backendOwned = restaurantOwnedTablesFromGate(backendGate);

  assert.ok(staticOwned.includes("purchase_lines"), "purchase_lines must be tenant-scoped in the static gate");
  assert.ok(staticOwned.includes("inventory_events"), "inventory_events must be tenant-scoped in the static gate");
  assert.ok(
    staticOwned.includes("inventory_count_sessions"),
    "inventory_count_sessions must be tenant-scoped in the static gate"
  );
  assert.ok(
    staticOwned.includes("purchase_line_item_key_aliases"),
    "tip purchase-line alias tables must be tenant-scoped in the static gate"
  );
  assert.deepEqual(
    staticOwned,
    backendOwned,
    "security-static restaurantOwnedTables must match security-backend exactly"
  );
});

test("backend security script proves local RLS, Data API grants, and firewall guards", () => {
  const script = readFileSync("scripts/security-backend.mjs", "utf8");

  assert.match(script, /security-static\.mjs/);
  assert.match(script, /major_version\s+must\s+be\s+15\+/i);
  assert.match(script, /enable\\\\s\+row\\\\s\+level\\\\s\+security/i);
  assert.match(script, /authenticated Data API grant/i);
  assert.match(script, /restaurant_id uuid not null/i);
  assert.match(script, /auth\.role/i);
  assert.match(script, /SECURITY DEFINER/i);
  assert.match(script, /buildFinalFunctionInventory/);
  assert.match(script, /buildFinalAuthenticatedTablePrivileges/);
  assert.match(script, /selectOnlyAuthenticatedTables/);
  assert.match(script, /must not retain authenticated DML grants after service\/Edge ownership/i);
  assert.match(script, /verify_jwt\s*=\s*true/i);
  assert.match(script, /requireAuthenticatedContext/);
  assert.match(script, /reserveFunctionInvocation/);
  assert.match(script, /recordFunctionSecurityEvent/);
  assert.doesNotMatch(script, /Hosted staging tenant checks skipped/i);
  assert.doesNotMatch(script, /staging-tenant-check\.mjs/);
});

test("private-beta closure fails closed and runs every hosted proof", () => {
  const combined = readFileSync("scripts/verify-private-beta-security.mjs", "utf8");
  const hosted = readFileSync("scripts/verify-hosted-security.mjs", "utf8");

  for (const required of [
    "SUPABASE_STAGING_URL",
    "SUPABASE_STAGING_PROJECT_REF",
    "SUPABASE_STAGING_ANON_KEY",
    "SUPABASE_STAGING_SECRET_KEY",
    "MISE_STAGING_MARKER",
    "MISE_STAGING_SEED_PASSWORD"
  ]) {
    assert.match(combined, new RegExp(required));
    assert.match(hosted, new RegExp(required));
  }
  assert.match(combined, /fail-closed/i);
  assert.match(combined, /verify:private-beta-security:local/);
  assert.match(combined, /verify:private-beta-security:hosted/);
  assert.match(hosted, /staging:seed/);
  assert.match(hosted, /staging:client-race/);
  assert.match(hosted, /staging:tenant-check/);
  assert.match(hosted, /staging:service-rpc/);
  assert.match(hosted, /staging:edge-concurrency/);
});

test("staging tenant check covers private-beta restaurant data and role boundaries", () => {
  const script = readFileSync("scripts/staging-tenant-check.mjs", "utf8");
  const seed = readFileSync("scripts/staging-seed.mjs", "utf8");

  const tenantTables = [
    "pos_sales",
    "inventory_items",
    "menu_item_ingredients",
    "purchase_recommendations",
    "supplier_orders",
    "pos_integrations",
    "sales_imports",
    "insights",
    "supplier_items",
    "purchase_orders",
    "ai_insights",
    "restaurant_email_connections",
    "supplier_recipients",
    "setup_attachments",
    "audit_logs",
    "restaurant_memberships"
  ];
  tenantTables.forEach((table) => assert.match(script, new RegExp(table)));
  const operationalTables = tenantTables.filter((table) => table !== "restaurant_memberships");
  const mutationMatrix = script.slice(
    script.indexOf("const crossTenantMutationProbes"),
    script.indexOf("const directInventoryUpdate")
  );
  operationalTables.forEach((table) => {
    assert.match(seed, new RegExp(`upsert\\(["']${table}["']`));
    assert.match(mutationMatrix, new RegExp(`table: ["']${table}["']`));
  });

  assert.match(script, /unauthenticated users cannot read restaurant inventory/i);
  assert.match(script, /manager A cannot read tenant B/i);
  assert.match(script, /crossTenantMutationProbes/);
  assert.match(script, /cannot INSERT into unrelated tenant C/i);
  assert.match(script, /cannot UPDATE tenant B/i);
  assert.match(script, /cannot DELETE tenant B/i);
  assert.match(script, /tenant B .* fixture remains unchanged/i);
  assert.match(script, /staff cannot update inventory rows/i);
  assert.match(script, /owner A can update tenant A restaurant profile/i);
  assert.match(script, /client audit insert rejects forged actor_user_id/i);
  assert.match(script, /tenant B .* was not mutated/i);
});

test("hosted Edge and service RPC checks forge every privileged tenant boundary", () => {
  const edge = readFileSync("scripts/staging-edge-concurrency.mjs", "utf8");
  const serviceRpc = readFileSync("scripts/staging-service-rpc-check.mjs", "utf8");

  for (const functionName of [
    "sync-pos-sales",
    "generate-ai-insights",
    "link-gmail",
    "send-supplier-email",
    "operational-workflows"
  ]) {
    assert.match(edge, new RegExp(functionName));
  }
  assert.match(
    edge,
    /functionName: "link-gmail",[\s\S]*?token: ownerA\.token,[\s\S]*?restaurantId: tenantB/,
    "the Gmail tenant-forgery probe uses a source-tenant-authorized owner"
  );
  assert.match(edge, /sameTenantInvocations/);
  assert.match(edge, /must pass the source-tenant role boundary/);
  assert.match(edge, /authorized caller cannot forge tenant B/i);

  for (const functionName of [
    "reserve_edge_function_invocation",
    "record_edge_function_security_event",
    "service_fetch_operational_planning_snapshot",
    "service_mark_operational_signals_pending",
    "service_commit_operational_signals",
    "service_update_inventory_and_signals",
    "service_create_inventory_item_and_signals",
    "service_begin_inventory_count_session",
    "service_approve_inventory_count_session",
    "service_save_recipe_and_signals",
    "service_delete_recipe_and_signals",
    "service_create_rules_engine_ai_insight",
    "service_record_edge_audit_log"
  ]) {
    assert.match(serviceRpc, new RegExp(functionName));
  }
  assert.match(serviceRpc, /await assertStagingPreflight\(\)/);
  assert.match(serviceRpc, /createClient\(url, secretKey/);
  assert.ok(
    serviceRpc.indexOf("await assertStagingPreflight()") < serviceRpc.indexOf("createClient(url, secretKey"),
    "the staging marker must be verified before the service key is transmitted"
  );
});

test("rendered staging races cover every tenant-sensitive operational surface", () => {
  const script = readFileSync("scripts/staging-client-race.mjs", "utf8");

  for (const marker of [
    "Luna chicken",
    "Espresso Beans",
    "Northside espresso",
    "Cafe Supply",
    "Back to inventory",
    "Back to orders",
    "approve_purchase_recommendation"
  ]) {
    assert.match(script, new RegExp(marker));
  }
  assert.match(script, /tenantAInventoryId/);
  assert.match(script, /tenantBInventoryId/);
  assert.match(script, /tenantAOrderId/);
  assert.match(script, /tenantBOrderId/);
  assert.match(script, /Fetch\.requestPaused/);
  assert.match(script, /Dual-tenant account did not establish tenant A before race checks/);
});

test("approval quantity bounds are enforced at service, demo, and RPC boundaries", () => {
  const service = readFileSync("services/application/orders.ts", "utf8");
  const inventoryService = readFileSync("services/application/inventory.ts", "utf8");
  const setupService = readFileSync("services/application/setup.ts", "utf8");
  const demo = readFileSync("services/demo/demoWorkflows.ts", "utf8");
  const migration = readFileSync(
    "supabase/migrations/20260714035118_enforce_approval_quantity_bounds.sql",
    "utf8"
  );

  assert.match(service, /requireRecommendationApprovalQuantity\(recommendedQuantity\)/);
  assert.match(inventoryService, /requireInventoryItemPatch\(patch\)/);
  assert.match(inventoryService, /requireRecipeBaselineQuantity\(quantityUsedPerSale\)/);
  assert.match(setupService, /validateSetupInput\(input\)[\s\S]*saveRestaurantSetupSnapshot/);
  assert.match(demo, /recommendedQuantity\s*<=\s*0/);
  assert.match(demo, /recommendedQuantity\s*>\s*1_000_000/);
  assert.match(migration, /p_recommended_quantity\s*<=\s*0/);
  assert.match(migration, /p_recommended_quantity\s*>\s*1000000/);
  assert.match(migration, /'NaN',\s*'Infinity',\s*'-Infinity'/);
  assert.match(migration, /security\s+definer/i);
  assert.match(migration, /auth\.uid\(\)\s+is\s+null/i);
  assert.match(migration, /revoke\s+all[\s\S]*from\s+public,\s*anon/i);
});

test("security readiness document defines private-beta backend rules and public launch blockers", () => {
  const doc = readFileSync("docs/security-readiness.md", "utf8");

  assert.match(doc, /npm run verify:private-beta-security/);
  assert.match(doc, /`restaurant_memberships` is the authorization source/);
  assert.match(doc, /explicit `authenticated` grants/);
  assert.match(doc, /No policy may use broad `USING \(true\)`/);
  assert.match(doc, /Demo data is local-only/);
  assert.match(doc, /verify_jwt = true/);
  assert.match(doc, /Provider credentials belong in backend-only Supabase Edge Function secrets/);
  assert.match(doc, /Provider enablement is dual-gated/);
  assert.match(doc, /Do not use real restaurant data until all are true/);
  assert.match(doc, /Public-Launch Blockers/);
});

test("legacy ops tables lose authenticated DML while retaining SELECT", () => {
  const migration = readFileSync(
    "supabase/migrations/20260810121000_revoke_legacy_ops_table_client_dml.sql",
    "utf8",
  );
  const tenantTests = readFileSync("supabase/tests/database/tenant_isolation.test.sql", "utf8");
  const securityBackend = readFileSync("scripts/security-backend.mjs", "utf8");

  for (const table of ["sales_imports", "supplier_items", "purchase_orders"]) {
    assert.match(
      migration,
      new RegExp(`revoke insert, update, delete on public\\.${table} from authenticated`, "i"),
    );
    assert.match(
      migration,
      new RegExp(`grant select on public\\.${table} to authenticated`, "i"),
    );
    assert.match(securityBackend, new RegExp(`"${table}"`));
  }
  assert.match(migration, /Managers can insert sales imports/i);
  assert.match(migration, /Managers can insert supplier items/i);
  assert.match(migration, /Managers can insert purchase orders/i);
  assert.match(tenantTests, /sales import writes are service\/Edge-only/i);
  assert.match(tenantTests, /supplier item writes are service\/Edge-only/i);
  assert.match(tenantTests, /legacy purchase order writes are service\/Edge-only/i);
});

test("orphan operational write policies are dropped and pinned SELECT-only", () => {
  const migration = readFileSync(
    "supabase/migrations/20260810122000_drop_orphan_operational_write_policies.sql",
    "utf8",
  );
  const tenantTests = readFileSync("supabase/tests/database/tenant_isolation.test.sql", "utf8");
  const securityBackend = readFileSync("scripts/security-backend.mjs", "utf8");

  for (const policy of [
    "Managers can insert inventory",
    "Managers can update inventory",
    "Owners and admins can delete inventory",
    "Managers can insert menu mappings",
    "Managers can update menu mappings",
    "Owners and admins can delete menu mappings",
    "Managers can insert sales",
    "Managers can update sales",
    "Owners and admins can delete sales",
    "Managers can insert setup attachments",
    "Managers can update setup attachments",
    "Owners and admins can delete setup attachments",
  ]) {
    assert.match(
      migration,
      new RegExp(`drop policy if exists "${policy}"`, "i"),
    );
  }
  for (const table of [
    "inventory_items",
    "menu_item_ingredients",
    "pos_sales",
    "setup_attachments",
    "inventory_count_sessions",
    "inventory_count_lines",
  ]) {
    assert.match(securityBackend, new RegExp(`"${table}"`));
  }
  assert.match(
    tenantTests,
    /Edge-owned operational tables retain no authenticated write policies/i,
  );
});

test("inventory count sessions are service-owned with ledger approve path", () => {
  const inventoryWorkflow = readFileSync("services/application/inventory.ts", "utf8");
  const repository = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  const edge = readFileSync("supabase/functions/operational-workflows/index.ts", "utf8");
  const migration = readFileSync(
    "supabase/migrations/20260810140000_inventory_count_sessions_ledger.sql",
    "utf8"
  );
  const countSourceAuthority = readFileSync(
    "supabase/migrations/20261105220000_inventory_count_session_source_authority.sql",
    "utf8"
  );
  const pgTap = readFileSync(
    "supabase/tests/database/inventory_count_sessions.test.sql",
    "utf8"
  );
  const validation = readFileSync("services/miseValidation.ts", "utf8");
  const tenantAccess = readFileSync("services/tenantAccess.ts", "utf8");
  const ledger = readFileSync("services/domain/inventoryLedger.ts", "utf8");

  assert.match(inventoryWorkflow, /beginInventoryCountSession/);
  assert.match(inventoryWorkflow, /beginOrResumeInventoryCountSession/);
  assert.match(inventoryWorkflow, /approveInventoryCountSession[\s\S]*planCountSessionApprovals/);
  assert.match(repository, /action:\s*"begin_count_session"/i);
  assert.match(repository, /action:\s*"approve_count_session"/i);
  assert.match(edge, /"begin_count_session"/);
  assert.match(edge, /HttpError\(409,\s*"A count session is already open for this restaurant"\)/);
  assert.match(edge, /"approve_count_session"/);
  assert.match(edge, /staffOperationalActions/);
  assert.match(edge, /service_approve_inventory_count_session/);
  assert.match(edge, /inventory_count_session_approved/);
  assert.match(edge, /requireCountLineUpdates[\s\S]*note/);
  assert.match(migration, /create table if not exists public\.inventory_count_sessions/i);
  assert.match(migration, /create table if not exists public\.inventory_count_lines/i);
  assert.match(migration, /insert into public\.inventory_events/i);
  assert.match(migration, /event_type,\s*[\s\S]*'count'/i);
  assert.match(migration, /'approve_count_session'/i);
  assert.doesNotMatch(migration, /inventory_movements/i);
  assert.doesNotMatch(migration, /update public\.inventory_items[\s\S]*current_quantity/i);
  assert.match(migration, /array\['owner', 'admin', 'manager', 'staff'\]/i);
  assert.match(migration, /revoke\s+all\s+on\s+function\s+public\.service_approve_inventory_count_session[\s\S]*authenticated/i);
  assert.match(migration, /grant\s+execute\s+on\s+function\s+public\.service_approve_inventory_count_session[\s\S]*service_role/i);
  assert.match(migration, /grant select on public\.inventory_count_sessions to authenticated/i);
  assert.doesNotMatch(migration, /grant insert on table public\.inventory_count_sessions to authenticated/i);
  assert.match(countSourceAuthority, /enforce_inventory_count_session_source/);
  assert.match(
    countSourceAuthority,
    /if p_event_type = 'count' then[\s\S]*approved count session/
  );
  assert.match(ledger, /count_requires_session/);
  // Privilege proofs must use portable has_function_privilege. Counting call
  // sites from source (not a prior run) keeps plan() honest if helpers are added.
  assert.doesNotMatch(pgTap, /function_privs_are\s*\(/i);
  assert.match(pgTap, /has_function_privilege\(\s*'service_role'/i);
  assert.match(pgTap, /has_function_privilege\(\s*'authenticated'/i);
  const pgTapAssertionCalls = [
    ...pgTap.matchAll(/^\s*select\s+(?:has_table|policies_are|is)\s*\(/gim)
  ].length;
  assert.equal(pgTapAssertionCalls, 8);
  assert.match(pgTap, new RegExp(`select\\s+plan\\(\\s*${pgTapAssertionCalls}\\s*\\)`, "i"));
  assert.match(validation, /requireInventoryCountLineNote/);
  assert.match(tenantAccess, /canDraftInventoryCount/);
  assert.match(tenantAccess, /canApproveInventoryCount/);
  const staffActionsBlock =
    edge.match(/staffOperationalActions = new Set<OperationalAction>\(\[([\s\S]*?)\]\)/)?.[1] ?? "";
  assert.match(staffActionsBlock, /"begin_count_session"/);
  assert.match(staffActionsBlock, /"save_count_lines"/);
  assert.match(staffActionsBlock, /"submit_count_session"/);
  assert.doesNotMatch(staffActionsBlock, /approve_count_session/);
  assert.doesNotMatch(staffActionsBlock, /cancel_count_session/);
});

test("staff waste recording is authorized on the ledger RPC and inventory UI", () => {
  const migration = readFileSync(
    "supabase/migrations/20261105230000_staff_inventory_waste_roles.sql",
    "utf8"
  );
  const detail = readFileSync("app/inventory/[id].tsx", "utf8");
  const list = readFileSync("app/(tabs)/inventory.tsx", "utf8");
  const tenantAccess = readFileSync("services/tenantAccess.ts", "utf8");
  const domain = readFileSync("services/domain/inventoryWaste.ts", "utf8");
  const pgTap = readFileSync("supabase/tests/database/staff_inventory_waste.test.sql", "utf8");

  assert.match(domain, /INVENTORY_WASTE_RECORD_ROLES/);
  assert.match(domain, /canRecordInventoryWaste/);
  assert.match(tenantAccess, /export function canRecordInventoryWaste/);
  assert.match(
    migration,
    /p_event_type = 'waste'[\s\S]*array\['owner', 'admin', 'manager', 'staff'\]/i
  );
  assert.match(
    migration,
    /elsif not private\.has_restaurant_role\([\s\S]*array\['owner', 'admin', 'manager'\]/i
  );
  assert.match(migration, /Inventory counts must come from an approved count session/i);
  assert.match(migration, /grant execute on function public\.record_inventory_event/i);
  assert.match(detail, /canRecordWaste/);
  assert.match(detail, /staffWasteOnly/);
  assert.match(detail, /inventory\.detail\.limitedAccess/);
  assert.match(list, /showStaffWasteTip/);
  assert.match(pgTap, /staff can record a scoped waste event/i);
  assert.match(pgTap, /staff cannot record count events/i);
  assert.match(pgTap, /staff cannot record waste for another restaurant/i);
  assert.match(pgTap, /now\(\)/);
});

test("storage locations and transfers stay select-only with guarded RPCs", () => {
  const migration = readFileSync(
    "supabase/migrations/20261105010000_storage_locations_and_transfer.sql",
    "utf8"
  );
  const putawayMigration = readFileSync(
    "supabase/migrations/20261105020000_receive_putaway_waste_station_attribution.sql",
    "utf8"
  );
  const securityBackend = readFileSync("scripts/security-backend.mjs", "utf8");
  const securityStatic = readFileSync("scripts/security-static.mjs", "utf8");
  const tenantAccess = readFileSync("services/tenantAccess.ts", "utf8");

  assert.match(migration, /create table if not exists public\.storage_locations/i);
  assert.match(migration, /create table if not exists public\.inventory_location_balances/i);
  assert.match(migration, /revoke all on table public\.storage_locations from public, anon, authenticated/i);
  assert.match(migration, /grant select on public\.storage_locations to authenticated/i);
  assert.match(migration, /revoke all on table public\.inventory_location_balances from public, anon, authenticated/i);
  assert.match(migration, /grant select on public\.inventory_location_balances to authenticated/i);
  assert.match(migration, /create or replace function public\.transfer_inventory/i);
  assert.match(migration, /array\['owner', 'admin', 'manager', 'staff'\]/);
  assert.match(migration, /grant execute on function public\.transfer_inventory[\s\S]*to authenticated/i);
  assert.doesNotMatch(
    migration,
    /grant execute on function public\.transfer_inventory[\s\S]*to service_role/i
  );
  assert.match(migration, /when new\.event_type = 'transfer' then prior_quantity/);
  assert.match(migration, /Transfer ledger events must use quantity 0/);
  assert.match(migration, /inventory_transfer_recorded/);
  assert.match(
    migration,
    /'purchase_lines_recorded',\s*'purchase_line_confidence_downgraded',\s*'inventory_transfer_recorded'/
  );
  assert.match(putawayMigration, /apply_inventory_receive_putaway/);
  assert.match(putawayMigration, /apply_inventory_waste_station_deduction/);
  assert.match(putawayMigration, /storageLocationId/);
  assert.match(securityBackend, /"storage_locations"/);
  assert.match(securityBackend, /"inventory_location_balances"/);
  assert.match(securityBackend, /"purchase_lines"/);
  assert.match(securityStatic, /"storage_locations"/);
  assert.match(tenantAccess, /canTransferInventory/);
  assert.match(tenantAccess, /canManageStorageLocations/);
});
