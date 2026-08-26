import type {
  AppUser,
  AiInsight,
  AuditLog,
  Insight,
  InventoryItem,
  InventoryCountSessionDetail,
  MenuItemIngredient,
  PosIntegration,
  PosProvider,
  PosSale,
  PurchaseOrder,
  PurchaseRecommendation,
  Restaurant,
  RestaurantEmailConnection,
  SalesImport,
  SupplierItem,
  SupplierOrder,
  SupplierRecipient,
  Supplier
} from "../../types/mise";
import type { SetupPosSaleDraft } from "../domain/setupDrafts";
import type { OperationalFindingDecision } from "../domain/operationalFindingDecisions";
import type { InventoryEvent } from "../domain/inventoryLedger";
import type { PurchaseDecisionEvent } from "../domain/purchaseDecisionMemory";
import { fromPurchaseLinesRecorded, type ActivityEvent } from "../domain/activityEvents";
import {
  PURCHASE_LINE_EVIDENCE_VERSION,
  PURCHASE_LINE_NORMALIZATION_VERSION,
  computePurchaseLineConsistencyFlags,
  normalizePurchaseLineDescription,
  resolvePurchaseLineConfidence,
  type PurchaseLine,
  type PurchaseLineConfidence,
  type PurchaseLineSource,
  type PurchaseLineType
} from "../domain/purchaseLines";
import { addDays, toDateKeyInTimeZone } from "../../utils/format";
import { DEMO_DATASET, type DemoDatasetId } from "./demoDataset";
import {
  buildDemoSupplierCatalog,
  demoSupplierIdForLegacyName,
  findDemoSupplierById,
  findDemoSupplierByLegacyName,
  isDemoSupplierId
} from "./demoSupplierIdentity";

export const DEMO_RESTAURANT_ID = DEMO_DATASET.restaurant.id;
export const DEMO_USER_ID = DEMO_DATASET.user.id;
export const DEMO_RESTAURANT_TIME_ZONE = DEMO_DATASET.restaurant.timezone;

const itemIds = {
  chicken: "00000000-0000-4000-8000-000000000101",
  eggs: "00000000-0000-4000-8000-000000000102",
  rice: "00000000-0000-4000-8000-000000000103",
  lettuce: "00000000-0000-4000-8000-000000000104",
  tomatoes: "00000000-0000-4000-8000-000000000105",
  beef: "00000000-0000-4000-8000-000000000106",
  pancakeMix: "00000000-0000-4000-8000-000000000107"
};

export type StoredOperationalFindingDecision = {
  id: string;
  sequence: number;
  restaurant_id: string;
  finding_id: string;
  policy_version: string;
  decision_type: OperationalFindingDecision["decisionType"];
  finding_generated_at: string;
  finding_category: OperationalFindingDecision["findingCategory"];
  severity: OperationalFindingDecision["severity"];
  confidence_score: number;
  evidence: OperationalFindingDecision["evidence"];
  original_recommended_action: string;
  edited_recommended_action: string | null;
  client_event_id: string;
  idempotency_key: string;
  actor_user_id: string | null;
  recorded_at: string;
};

export interface DemoState {
  schema_version: 15;
  restaurants: Restaurant[];
  users: AppUser[];
  /** Durable tenant-scoped supplier identities. Names are presentation only. */
  suppliers: Supplier[];
  posSales: PosSale[];
  inventoryItems: InventoryItem[];
  menuItemIngredients: MenuItemIngredient[];
  purchaseRecommendations: PurchaseRecommendation[];
  supplierOrders: SupplierOrder[];
  insights: Insight[];
  posIntegrations: PosIntegration[];
  salesImports: SalesImport[];
  supplierItems: SupplierItem[];
  purchaseOrders: PurchaseOrder[];
  aiInsights: AiInsight[];
  auditLogs: AuditLog[];
  operationalFindingDecisions: StoredOperationalFindingDecision[];
  /** MISE-004A append-only purchase decision evidence. */
  purchaseDecisionEvents: PurchaseDecisionEvent[];
  /** MISE-004C append-only purchase line ledger. */
  purchaseLines: import("../domain/purchaseLines").PurchaseLine[];
  /** Manager-verified purchase-line → inventory-item bindings. */
  purchaseLineItemLinks: import("../domain/purchaseLineItemLinks").PurchaseLineItemLink[];
  /** Manager-verified post-hoc credit → purchase attachments. */
  purchaseLineCreditAttachments: import("../domain/purchaseLineCreditAttachments").PurchaseLineCreditAttachment[];
  /** Manager-verified exact purchase-line item-key aliases for unmatched credits. */
  purchaseLineItemKeyAliases: import("../domain/purchaseLineItemKeyAliases").PurchaseLineItemKeyAlias[];
  emailConnections: RestaurantEmailConnection[];
  supplierRecipients: SupplierRecipient[];
  /** Operator-facing activity mirror of hosted activity_events. */
  activityEvents: import("../domain/activityEvents").ActivityEvent[];
  /** Correctable restaurant memory mirror of hosted restaurant_memories. */
  restaurantMemories: import("../domain/restaurantMemory").RestaurantMemory[];
  /** Prepared/pending Mise actions mirror of hosted mise_actions. */
  miseActions: import("../domain/miseActions").MiseAction[];
  /** Monotonic per-order token mirroring supplier_orders.send_content_revision. */
  supplierSendContentRevisions: Record<string, number>;
  /** Restaurant autonomy rules mirror of hosted restaurant_autonomy_rules. */
  autonomyRules: import("../domain/restaurantAutonomy").RestaurantAutonomyRule[];
  /** Action outcome mirror of hosted action_outcomes. */
  actionOutcomes: import("../domain/miseActions").Outcome[];
  /** Append-only inventory ledger mirror of hosted inventory_events. */
  inventoryEvents: InventoryEvent[];
  /** Station registry mirror of hosted storage_locations. */
  storageLocations: import("../../types/mise").StorageLocation[];
  /** Per-station balances mirror of hosted inventory_location_balances. */
  inventoryLocationBalances: import("../../types/mise").InventoryLocationBalance[];
  /** Open and historical inventory count sessions. */
  inventoryCountSessions: InventoryCountSessionDetail[];
  /** Supplier confirmation mirror of hosted supplier_order_confirmations. */
  supplierOrderConfirmations: import("../domain/supplierConfirmationDeliveryApply").SupplierOrderConfirmationRecord[];
  /** Supplier delivery mirror of hosted supplier_deliveries. */
  supplierDeliveries: Array<{
    id: string;
    restaurant_id: string;
    supplier_order_id: string;
    status: string;
    received_at: string;
    client_delivery_id: string;
    notes: string | null;
    created_at: string;
  }>;
  /** Supplier delivery line mirror of hosted supplier_delivery_items. */
  supplierDeliveryItems: Array<{
    id: string;
    restaurant_id: string;
    delivery_id: string;
    inventory_item_id: string;
    ordered_quantity: number | null;
    received_quantity: number;
    damaged_quantity: number;
    missing_quantity: number;
    canonical_unit: string;
  }>;
  /** Shared operating-task mirror of hosted restaurant_tasks. */
  restaurantTasks: import("../domain/restaurantTasks").RestaurantTask[];
  /** Run-ledger mirror of hosted public.recalculation_runs. */
  recalculationRuns: import("../repositories/repositoryContracts").PersistedRecalculationRun[];
  currentRestaurantId: string;
  posProvider: PosProvider | null;
  posConnectedAt: string | null;
}

export type StoredDemoState = Partial<Omit<DemoState, "schema_version">> & {
  schema_version?: number;
};

export interface DemoStateRepairResult {
  state: DemoState;
  migrated: boolean;
}

export type DemoPreset = DemoDatasetId;

export interface DemoSetupProfile {
  preset?: DemoPreset;
  supplierNames?: string[];
  inventoryItemNames?: string[];
  recipeBaselineText?: string;
  posSales?: SetupPosSaleDraft[];
}

/**
 * Demo "current day" sales are seeded with IDs whose numeric suffix falls in
 * [301, 400). The repository rolls their sale_date forward to today on every
 * read so a stored demo state never looks stale. Keep this predicate in sync
 * with the sale fixtures below (…000000000301 through …000000000306).
 */
const ROLLING_DEMO_SALE_SUFFIX_MIN = 301;
const ROLLING_DEMO_SALE_SUFFIX_MAX = 400;

export function isRollingDemoCurrentDaySale(saleId: string) {
  const suffix = Number.parseInt(saleId.slice(-12), 10);
  return (
    Number.isFinite(suffix) &&
    suffix >= ROLLING_DEMO_SALE_SUFFIX_MIN &&
    suffix < ROLLING_DEMO_SALE_SUFFIX_MAX
  );
}

export const salesBaselines: Record<string, number> = {
  "Chicken Bowl": 32,
  Burger: 26,
  "Fried Rice": 23,
  "Caesar Salad": 16,
  Pancakes: 18,
  "General Tso Chicken": 38,
  "Orange Chicken": 34,
  "Beef Lo Mein": 30,
  "Pork Fried Rice": 28,
  Dumplings: 24,
  "Egg Drop Soup": 18
};

/**
 * Stable MISE-004C seed so demo browse/correction/alias tips have real ledger
 * rows: confirmed invoice lines, one unverifiable line, and a differently
 * worded credit that stays unmatched without fuzzy matching.
 */
function buildSeededDemoPurchaseLine(input: {
  id: string;
  supplierId: string;
  lineIndex: number;
  lineType: PurchaseLineType;
  rawItemDescription: string;
  quantity: number | null;
  unitOfMeasure: string | null;
  unitPrice: number | null;
  extendedPrice: number | null;
  currency: string | null;
  transactionDate: string;
  receivedDate: string | null;
  source: PurchaseLineSource;
  sourceDocumentReference: string;
  correlationId: string;
  parseConfidence: PurchaseLineConfidence;
  recordedAt: string;
}): PurchaseLine {
  const normalization = normalizePurchaseLineDescription(input.rawItemDescription);
  const packSize = normalization.packSize;
  const consistencyFlags = computePurchaseLineConsistencyFlags({
    quantity: input.quantity,
    unitOfMeasure: input.unitOfMeasure,
    packSize,
    unitPrice: input.unitPrice,
    extendedPrice: input.extendedPrice,
    transactionDate: input.transactionDate,
    receivedDate: input.receivedDate,
    statedPackSize: packSize,
    describedPackSize: packSize
  });
  const parseConfidence = resolvePurchaseLineConfidence({
    requested: input.parseConfidence,
    quantity: input.quantity,
    unitOfMeasure: input.unitOfMeasure,
    unitPrice: input.unitPrice,
    extendedPrice: input.extendedPrice,
    normalizedItemKey: normalization.normalizedItemKey,
    consistencyFlags
  });
  return {
    id: input.id,
    restaurantId: DEMO_RESTAURANT_ID,
    supplierId: input.supplierId,
    lineIndex: input.lineIndex,
    revision: 0,
    lineType: input.lineType,
    rawItemDescription: input.rawItemDescription,
    normalizedItemKey: normalization.normalizedItemKey,
    normalizationVersion: PURCHASE_LINE_NORMALIZATION_VERSION,
    quantity: input.quantity,
    unitOfMeasure: input.unitOfMeasure,
    packSize,
    unitPrice: input.unitPrice,
    extendedPrice: input.extendedPrice,
    currency: input.currency,
    transactionDate: input.transactionDate,
    receivedDate: input.receivedDate,
    source: input.source,
    sourceDocumentReference: input.sourceDocumentReference,
    correlationId: input.correlationId,
    parseConfidence,
    consistencyFlags,
    signedQuantity:
      input.quantity === null
        ? null
        : input.lineType === "credit"
          ? -input.quantity
          : input.quantity,
    signedExtendedPrice:
      input.extendedPrice === null
        ? null
        : input.lineType === "credit"
          ? -input.extendedPrice
          : input.extendedPrice,
    creditsLineId: null,
    supersedesLineId: null,
    evidenceVersion: PURCHASE_LINE_EVIDENCE_VERSION,
    recordedBy: DEMO_USER_ID,
    recordedAt: input.recordedAt
  };
}

function buildSeededDemoPurchaseLines(input: {
  supplierId: (displayName: string) => string;
  transactionDate: string;
  recordedAt: string;
}): { purchaseLines: PurchaseLine[]; activityEvents: ActivityEvent[] } {
  const produceSupplierId = input.supplierId("Local Produce Co.");
  const poultrySupplierId = input.supplierId("Fresh Poultry Supply");
  const produceInvoice = "INV-DEMO-1042";
  const poultryInvoice = "INV-DEMO-1043";
  const poultryCredit = "CM-DEMO-2201";
  const produceCorrelation = "00000000-0000-4000-8000-000000000d01";
  const poultryCorrelation = "00000000-0000-4000-8000-000000000d02";
  const creditCorrelation = "00000000-0000-4000-8000-000000000d03";

  const purchaseLines = [
    buildSeededDemoPurchaseLine({
      id: "00000000-0000-4000-8000-000000000c01",
      supplierId: produceSupplierId,
      lineIndex: 0,
      lineType: "purchase",
      rawItemDescription: "Tomatoes Vine Ripe",
      quantity: 20,
      unitOfMeasure: "lb",
      unitPrice: 1.85,
      extendedPrice: 37,
      currency: "USD",
      transactionDate: input.transactionDate,
      receivedDate: input.transactionDate,
      source: "invoice",
      sourceDocumentReference: produceInvoice,
      correlationId: produceCorrelation,
      parseConfidence: "confirmed",
      recordedAt: input.recordedAt
    }),
    buildSeededDemoPurchaseLine({
      id: "00000000-0000-4000-8000-000000000c02",
      supplierId: produceSupplierId,
      lineIndex: 1,
      lineType: "purchase",
      rawItemDescription: "Romaine Lettuce Heads",
      quantity: 24,
      unitOfMeasure: "each",
      unitPrice: 1.35,
      extendedPrice: 32.4,
      currency: "USD",
      transactionDate: input.transactionDate,
      receivedDate: input.transactionDate,
      source: "invoice",
      sourceDocumentReference: produceInvoice,
      correlationId: produceCorrelation,
      parseConfidence: "confirmed",
      recordedAt: input.recordedAt
    }),
    buildSeededDemoPurchaseLine({
      id: "00000000-0000-4000-8000-000000000c03",
      supplierId: poultrySupplierId,
      lineIndex: 0,
      lineType: "purchase",
      rawItemDescription: "Chicken Breast Boneless 40 LB Case",
      quantity: 2,
      unitOfMeasure: "case",
      unitPrice: 86.5,
      extendedPrice: 173,
      currency: "USD",
      transactionDate: input.transactionDate,
      receivedDate: input.transactionDate,
      source: "invoice",
      sourceDocumentReference: poultryInvoice,
      correlationId: poultryCorrelation,
      parseConfidence: "confirmed",
      recordedAt: input.recordedAt
    }),
    buildSeededDemoPurchaseLine({
      id: "00000000-0000-4000-8000-000000000c04",
      supplierId: poultrySupplierId,
      lineIndex: 1,
      lineType: "purchase",
      rawItemDescription: "Unlabeled Poultry Trim",
      quantity: 1,
      unitOfMeasure: "case",
      unitPrice: null,
      extendedPrice: null,
      currency: null,
      transactionDate: input.transactionDate,
      receivedDate: null,
      source: "invoice",
      sourceDocumentReference: poultryInvoice,
      correlationId: poultryCorrelation,
      parseConfidence: "confirmed",
      recordedAt: input.recordedAt
    }),
    buildSeededDemoPurchaseLine({
      id: "00000000-0000-4000-8000-000000000c05",
      supplierId: poultrySupplierId,
      lineIndex: 0,
      lineType: "credit",
      // Different wording on purpose: exact-key netting leaves this unmatched.
      rawItemDescription: "Boneless Chicken Breast",
      quantity: 1,
      unitOfMeasure: "case",
      unitPrice: 86.5,
      extendedPrice: 86.5,
      currency: "USD",
      transactionDate: input.transactionDate,
      receivedDate: null,
      source: "credit_memo",
      sourceDocumentReference: poultryCredit,
      correlationId: creditCorrelation,
      parseConfidence: "confirmed",
      recordedAt: input.recordedAt
    })
  ];

  const poultryActivity = fromPurchaseLinesRecorded({
    restaurantId: DEMO_RESTAURANT_ID,
    sourceDocumentReference: poultryInvoice,
    correlationId: poultryCorrelation,
    submittedLineCount: 2,
    recordedLineCount: 2,
    duplicateLineCount: 0,
    confirmedCount: 1,
    estimatedCount: 0,
    couldNotVerifyCount: 1,
    occurredAt: input.recordedAt
  });
  poultryActivity.id = "00000000-0000-4000-8000-000000000e01";

  const creditActivity = fromPurchaseLinesRecorded({
    restaurantId: DEMO_RESTAURANT_ID,
    sourceDocumentReference: poultryCredit,
    correlationId: creditCorrelation,
    submittedLineCount: 1,
    recordedLineCount: 1,
    duplicateLineCount: 0,
    confirmedCount: 1,
    estimatedCount: 0,
    couldNotVerifyCount: 0,
    occurredAt: input.recordedAt
  });
  creditActivity.id = "00000000-0000-4000-8000-000000000e02";

  return {
    purchaseLines,
    activityEvents: [poultryActivity, creditActivity]
  };
}

export function createInitialDemoState(
  provider: PosProvider | null = DEMO_DATASET.defaultPosProvider,
  setupProfile?: DemoSetupProfile,
  nowDate = new Date()
): DemoState {
  const now = nowDate.toISOString();
  const restaurantTimeZone = DEMO_RESTAURANT_TIME_ZONE;
  const today = toDateKeyInTimeZone(nowDate, restaurantTimeZone);
  const yesterday = toDateKeyInTimeZone(addDays(nowDate, -1), restaurantTimeZone);
  const tomorrow = toDateKeyInTimeZone(addDays(nowDate, 1), restaurantTimeZone);
  const supplierId = (displayName: string) =>
    demoSupplierIdForLegacyName(DEMO_RESTAURANT_ID, displayName);
  const seededPurchaseLedger = buildSeededDemoPurchaseLines({
    supplierId,
    transactionDate: yesterday,
    recordedAt: now
  });

  const restaurant: Restaurant = {
    id: DEMO_RESTAURANT_ID,
    name: DEMO_DATASET.restaurant.name,
    address: "125 Market Street",
    cuisine_type: DEMO_DATASET.restaurant.cuisineType,
    brand_color: "#EF3F27",
    accent_color: "#EF3F27",
    logo_url: null,
    service_style: "fast_casual",
    timezone: restaurantTimeZone,
    currency: "USD",
    operational_profile: {
      serviceStyle: "fast_casual",
      orderCadence: ["Monday", "Thursday"],
      prepWindows: ["8:00 AM prep", "4:00 PM service reset"],
      primarySuppliers: ["Fresh Poultry Supply", "Restaurant Depot", "Local Produce Co."],
      inventoryReviewDays: ["Monday", "Thursday"],
      notes: "Lunch-heavy fast casual service with produce and protein checks before dinner."
    },
    created_at: now
  };

  const user: AppUser = {
    id: DEMO_USER_ID,
    restaurant_id: DEMO_RESTAURANT_ID,
    name: DEMO_DATASET.user.name,
    email: DEMO_DATASET.user.email,
    role: "owner",
    created_at: now
  };

  const inventoryItems: InventoryItem[] = [
    {
      id: itemIds.chicken,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Chicken breast",
      category: "Protein",
      unit: "lbs",
      current_quantity: 18,
      par_level: 60,
      reorder_threshold: 25,
lead_time_days: 2,
      minimum_order_quantity: 20,
      shelf_life_days: 4,
      safety_stock: 25,
      estimated_unit_cost: 3.7,
      supplier_id: supplierId("Fresh Poultry Supply"),
      supplier_name: "Fresh Poultry Supply",
      last_updated: now
    },
    {
      id: itemIds.eggs,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Eggs",
      category: "Dairy",
      unit: "units",
      current_quantity: 72,
      par_level: 240,
      reorder_threshold: 100,
      lead_time_days: 1,
      minimum_order_quantity: 30,
      estimated_unit_cost: 0.22,
      supplier_id: supplierId("Restaurant Depot"),
      supplier_name: "Restaurant Depot",
      last_updated: now
    },
    {
      id: itemIds.rice,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Rice",
      category: "Dry goods",
      unit: "lbs",
      current_quantity: 80,
      par_level: 100,
      reorder_threshold: 40,
      estimated_unit_cost: 0.9,
      supplier_id: supplierId("Dry Goods Wholesale"),
      supplier_name: "Dry Goods Wholesale",
      last_updated: now
    },
    {
      id: itemIds.lettuce,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Lettuce",
      category: "Produce",
      unit: "heads",
      current_quantity: 12,
      par_level: 35,
      reorder_threshold: 15,
lead_time_days: 1,
      minimum_order_quantity: 12,
      shelf_life_days: 5,
      safety_stock: 15,
      estimated_unit_cost: 1.4,
      supplier_id: supplierId("Local Produce Co."),
      supplier_name: "Local Produce Co.",
      last_updated: now
    },
    {
      id: itemIds.tomatoes,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Tomatoes",
      category: "Produce",
      unit: "lbs",
      current_quantity: 10,
      par_level: 30,
      reorder_threshold: 12,
lead_time_days: 1,
      minimum_order_quantity: 10,
      shelf_life_days: 7,
      safety_stock: 12,
      estimated_unit_cost: 1.8,
      supplier_id: supplierId("Local Produce Co."),
      supplier_name: "Local Produce Co.",
      last_updated: now
    },
    {
      id: itemIds.beef,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Beef patties",
      category: "Protein",
      unit: "units",
      current_quantity: 45,
      par_level: 120,
      reorder_threshold: 50,
      estimated_unit_cost: 1.65,
      supplier_id: supplierId("Restaurant Depot"),
      supplier_name: "Restaurant Depot",
      last_updated: now
    },
    {
      id: itemIds.pancakeMix,
      restaurant_id: DEMO_RESTAURANT_ID,
      item_name: "Pancake mix",
      category: "Dry goods",
      unit: "lbs",
      current_quantity: 20,
      par_level: 50,
      reorder_threshold: 18,
      estimated_unit_cost: 1.2,
      supplier_id: supplierId("Dry Goods Wholesale"),
      supplier_name: "Dry Goods Wholesale",
      last_updated: now
    }
  ].map(withVerifiedDemoCanonicalUnits);

  const menuItemIngredients: MenuItemIngredient[] = [
    ingredient("00000000-0000-4000-8000-000000000201", "Chicken Bowl", itemIds.chicken, 0.5, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000202", "Chicken Bowl", itemIds.rice, 0.3, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000203", "Fried Rice", itemIds.rice, 0.4, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000204", "Fried Rice", itemIds.eggs, 2, "units"),
    ingredient("00000000-0000-4000-8000-000000000205", "Burger", itemIds.beef, 1, "units"),
    ingredient("00000000-0000-4000-8000-000000000206", "Burger", itemIds.tomatoes, 0.1, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000207", "Burger", itemIds.lettuce, 0.25, "heads"),
    ingredient("00000000-0000-4000-8000-000000000208", "Caesar Salad", itemIds.lettuce, 0.5, "heads"),
    ingredient("00000000-0000-4000-8000-000000000209", "Pancakes", itemIds.pancakeMix, 0.4, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000210", "Pancakes", itemIds.eggs, 2, "units")
  ];

  const posSales: PosSale[] = [
    sale("00000000-0000-4000-8000-000000000301", today, "Chicken Bowl", "Bowls", 42, 546, "Demo POS", now),
    sale("00000000-0000-4000-8000-000000000302", today, "Burger", "Sandwiches", 31, 465, "Demo POS", now),
    sale("00000000-0000-4000-8000-000000000303", today, "Fried Rice", "Bowls", 28, 336, "Demo POS", now),
    sale("00000000-0000-4000-8000-000000000304", today, "Caesar Salad", "Salads", 19, 247, "Demo POS", now),
    sale("00000000-0000-4000-8000-000000000305", today, "Pancakes", "Breakfast", 24, 288, "Demo POS", now)
  ];

  const state: DemoState = {
    schema_version: 15,
    restaurants: [restaurant],
    users: [user],
    suppliers: buildDemoSupplierCatalog(
      [
        "Fresh Poultry Supply",
        "Restaurant Depot",
        "Dry Goods Wholesale",
        "Local Produce Co."
      ].map((displayName) => ({
        restaurantId: DEMO_RESTAURANT_ID,
        displayName,
        createdAt: now
      })),
      now
    ),
    posSales,
    inventoryItems,
    storageLocations: [
      {
        id: "00000000-0000-4000-8000-000000000701",
        restaurant_id: DEMO_RESTAURANT_ID,
        name: "Main",
        sort_order: 0,
        is_active: true,
        created_at: now,
        updated_at: now
      },
      {
        id: "00000000-0000-4000-8000-000000000702",
        restaurant_id: DEMO_RESTAURANT_ID,
        name: "Walk-in",
        sort_order: 10,
        is_active: true,
        created_at: now,
        updated_at: now
      },
      {
        id: "00000000-0000-4000-8000-000000000703",
        restaurant_id: DEMO_RESTAURANT_ID,
        name: "Line",
        sort_order: 20,
        is_active: true,
        created_at: now,
        updated_at: now
      }
    ],
    inventoryLocationBalances: [],
    menuItemIngredients,
    purchaseRecommendations: [
      {
        id: "00000000-0000-4000-8000-000000000501",
        restaurant_id: DEMO_RESTAURANT_ID,
        inventory_item_id: itemIds.tomatoes,
        item_name: "Tomatoes",
        supplier_id: supplierId("Local Produce Co."),
        supplier_name: "Local Produce Co.",
        recommended_quantity: 20,
        unit: "lbs",
        reason: "Included in the current produce draft.",
        urgency: "medium",
        status: "approved",
        supplier_order_id: "00000000-0000-4000-8000-000000000601",
        created_at: now
      },
      {
        id: "00000000-0000-4000-8000-000000000502",
        restaurant_id: DEMO_RESTAURANT_ID,
        inventory_item_id: itemIds.lettuce,
        item_name: "Lettuce",
        supplier_id: supplierId("Local Produce Co."),
        supplier_name: "Local Produce Co.",
        recommended_quantity: 23,
        unit: "heads",
        reason: "Included in the current produce draft.",
        urgency: "medium",
        status: "approved",
        supplier_order_id: "00000000-0000-4000-8000-000000000601",
        created_at: now
      }
    ],
    supplierOrders: [
      {
        id: "00000000-0000-4000-8000-000000000601",
        restaurant_id: DEMO_RESTAURANT_ID,
        supplier_id: supplierId("Local Produce Co."),
        supplier_name: "Local Produce Co.",
        order_message:
          "Order draft for Local Produce Co.\n\nLettuce - 23 heads\nTomatoes - 20 lbs\n\nDelivery requested: Tomorrow morning\n\nNotes:\nRecommended based on recent sales and current inventory levels.",
        operator_note: "Recommended based on recent sales and current inventory levels.",
        status: "draft",
        delivery_date: tomorrow,
        created_at: now
      }
    ],
    insights: [],
    posIntegrations: [
      {
        id: "00000000-0000-4000-8000-000000000701",
        restaurant_id: DEMO_RESTAURANT_ID,
        provider: providerToIntegrationProvider(provider),
        status: provider ? "connected" : "not_connected",
        external_location_id: provider ? "demo-location" : null,
        last_sync_at: provider ? now : null,
        sync_cursor: null,
        planning_sync_status: provider ? "fresh" : "unknown",
        planning_synced_at: provider ? now : null,
        planning_sync_error_code: null,
        settings: { mode: "demo", importsSales: true, storesCredentials: false },
        created_at: now,
        updated_at: now
      }
    ],
    salesImports: [
      {
        id: "00000000-0000-4000-8000-000000000711",
        restaurant_id: DEMO_RESTAURANT_ID,
        pos_integration_id: "00000000-0000-4000-8000-000000000701",
        import_type: "pos_sync",
        status: "completed",
        source_file_name: null,
        records_processed: posSales.length,
        error_message: null,
        metadata: { provider: provider ?? "Demo POS" },
        imported_at: now
      }
    ],
    supplierItems: inventoryItems.map((item, index) => ({
      id: `00000000-0000-4000-8000-0000000008${String(index).padStart(2, "0")}`,
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: item.supplier_id,
      supplier_name: item.supplier_name,
      supplier_sku: null,
      item_name: item.item_name,
      unit: item.unit,
      pack_size: item.unit === "lbs" ? "10 lb case" : null,
      estimated_unit_cost: item.estimated_unit_cost,
      preferred: true,
      created_at: now,
      updated_at: now
    })),
    purchaseOrders: [],
    aiInsights: [],
    emailConnections: [
      {
        id: "00000000-0000-4000-8000-000000000a01",
        restaurant_id: DEMO_RESTAURANT_ID,
        provider: "gmail",
        status: "not_connected",
        sender_email: null,
        last_verified_at: null,
        created_at: now,
        updated_at: now
      }
    ],
    supplierRecipients: [
      {
        id: "00000000-0000-4000-8000-000000000b01",
        restaurant_id: DEMO_RESTAURANT_ID,
        supplier_id: supplierId("Fresh Poultry Supply"),
        supplier_name: "Fresh Poultry Supply",
        email: "orders@freshpoultry.example",
        created_at: now,
        updated_at: now
      },
      {
        id: "00000000-0000-4000-8000-000000000b02",
        restaurant_id: DEMO_RESTAURANT_ID,
        supplier_id: supplierId("Local Produce Co."),
        supplier_name: "Local Produce Co.",
        email: "produce@local.example",
        created_at: now,
        updated_at: now
      },
      {
        id: "00000000-0000-4000-8000-000000000b03",
        restaurant_id: DEMO_RESTAURANT_ID,
        supplier_id: supplierId("Restaurant Depot"),
        supplier_name: "Restaurant Depot",
        email: null,
        created_at: now,
        updated_at: now
      }
    ],
    operationalFindingDecisions: [],
    purchaseDecisionEvents: [],
    purchaseLines: seededPurchaseLedger.purchaseLines,
    purchaseLineItemLinks: [],
    purchaseLineCreditAttachments: [],
    purchaseLineItemKeyAliases: [],
    activityEvents: seededPurchaseLedger.activityEvents,
    restaurantMemories: [],
    miseActions: [],
    supplierSendContentRevisions: {
      "00000000-0000-4000-8000-000000000601": 1
    },
    autonomyRules: [],
    actionOutcomes: [],
    inventoryEvents: seedDemoPhysicalCountEvents(inventoryItems, nowDate),
    inventoryCountSessions: [],
    supplierOrderConfirmations: [],
    supplierDeliveries: [],
    supplierDeliveryItems: [],
    restaurantTasks: [],
    recalculationRuns: [],
    auditLogs: [
      {
        id: "00000000-0000-4000-8000-000000000901",
        restaurant_id: DEMO_RESTAURANT_ID,
        actor_user_id: DEMO_USER_ID,
        action: "demo_seeded",
        entity_table: "restaurants",
        entity_id: DEMO_RESTAURANT_ID,
        metadata: { provider: provider ?? "Demo POS" },
        created_at: now
      }
    ],
    currentRestaurantId: DEMO_RESTAURANT_ID,
    posProvider: provider,
    posConnectedAt: provider ? now : null
  };

  const presetState = applyDemoPreset(state, provider, now, setupProfile?.preset, nowDate);
  return applyDemoSetupProfile(presetState, setupProfile);
}

/**
 * Repairs persisted demo data without discarding operator history.
 *
 * Version 1 reused `rec_<inventory item id>` for every recommendation
 * lifecycle. After a fresh count, that produced duplicate React keys and made
 * an old handled recommendation indistinguishable from the new pending one.
 * Version 2 retained every handled row, kept only the newest pending row for an
 * item, assigns unique lifecycle ids, and restores the exact order link when a
 * legacy row can be matched safely. Version 3 adds the append-only operational
 * finding decision ledger without discarding an existing operator workspace.
 * Version 4 adds operator activity and restaurant memory mirrors for the
 * operational-backend foundation without discarding an existing workspace.
 * Version 5 adds action outcome and supplier delivery mirrors for export parity.
 * Version 6 adds centrally modeled restaurant tasks to the demo repository.
 * Version 7 persists the inventory event ledger for reset/export parity and
 * seeds reviewable waste evidence in the replaceable reference dataset.
 * Version 8 repairs interim reference stores that were created before the
 * seeded waste ledger was included.
 * Version 11 adds monotonic supplier-send content revisions so edit/revert
 * cycles cannot revive an older simulated approval.
 * Version 12 introduces durable tenant-scoped supplier UUIDs. Exact normalized
 * names are used once to repair legacy state; every subsequent demo workflow
 * groups, selects recipients, and serializes content by supplier_id.
 * Version 13 locks purchase-decision memory and pilot control mirrors.
 * Version 14 adds storage locations and per-station inventory balances for
 * transfers without changing restaurant on-hand totals.
 * Version 15 seeds the MISE-004C purchase-line ledger (and matching attention
 * activity) into empty workspaces that never recorded invoice lines. Operator
 * ingest history is retained whenever purchaseLines already has rows.
 * Fresh physical-count ledger events and verified canonical unit metadata are
 * also seeded so pilot readiness canRecommend matches the demo operating loop
 * without inventing mass/volume conversions.
 */
export function repairDemoState(raw: StoredDemoState): DemoStateRepairResult {
  const referenceRestaurantNameMatches =
    raw.restaurants?.[0]?.name?.trim().toLowerCase() ===
    DEMO_DATASET.restaurant.name.toLowerCase();
  const referenceInventoryNames = new Set(["Bell peppers", "Chicken thigh", "Jasmine rice"]);
  const referenceInventoryMatchCount = (raw.inventoryItems ?? []).filter((item) =>
    referenceInventoryNames.has(item.item_name)
  ).length;
  const usesReferenceDataset =
    referenceRestaurantNameMatches && referenceInventoryMatchCount >= 2;
  const seeded = createInitialDemoState(
    raw.posProvider ?? DEMO_DATASET.defaultPosProvider,
    usesReferenceDataset ? { preset: DEMO_DATASET.id } : undefined
  );
  const seedRestaurant = seeded.restaurants[0]!;
  const restaurants = (raw.restaurants ?? seeded.restaurants).map((restaurant) => ({
    ...seedRestaurant,
    ...restaurant,
    operational_profile: {
      ...seedRestaurant.operational_profile,
      ...(restaurant.operational_profile ?? {})
    }
  }));
  const sourceInventoryItems = raw.inventoryItems ?? seeded.inventoryItems;
  const sourceRecommendations = raw.purchaseRecommendations ?? seeded.purchaseRecommendations;
  const sourceSupplierOrders = raw.supplierOrders ?? seeded.supplierOrders;
  const sourceSupplierRecipients = raw.supplierRecipients ?? seeded.supplierRecipients;
  const sourceSupplierItems = raw.supplierItems ?? seeded.supplierItems;
  const sourcePurchaseOrders = raw.purchaseOrders ?? seeded.purchaseOrders;
  const allowLegacySupplierNameRepair = raw.schema_version == null || raw.schema_version < 12;
  const suppliers = repairDemoSupplierCatalog(
    raw,
    seeded,
    [
      ...sourceSupplierRecipients,
      ...sourceInventoryItems,
      ...sourceRecommendations,
      ...sourceSupplierOrders,
      ...sourceSupplierItems,
      ...sourcePurchaseOrders
    ],
    allowLegacySupplierNameRepair
  );
  const inventoryItems = sourceInventoryItems.map((item) => {
    const attached = attachDemoSupplierIdentity(
      item,
      suppliers,
      allowLegacySupplierNameRepair
    );
    const supplier = findDemoSupplierById(
      suppliers,
      attached.restaurant_id,
      attached.supplier_id
    );
    return withVerifiedDemoCanonicalUnits({
      ...attached,
      supplier_name: supplier?.display_name ?? attached.supplier_name
    });
  });
  const supplierOrders = sourceSupplierOrders.map((order) => ({
    ...attachDemoSupplierIdentity(order, suppliers, allowLegacySupplierNameRepair),
    operator_note: typeof order.operator_note === "string" ? order.operator_note : null
  }));
  const supplierRecipients = sourceSupplierRecipients.map((recipient) => {
    const attached = attachDemoSupplierIdentity(
      recipient,
      suppliers,
      allowLegacySupplierNameRepair
    );
    const supplier = findDemoSupplierById(
      suppliers,
      attached.restaurant_id,
      attached.supplier_id
    );
    return {
      ...attached,
      supplier_name: supplier?.display_name ?? attached.supplier_name
    };
  });
  const supplierItems = sourceSupplierItems.map((item) => {
    const attached = attachDemoSupplierIdentity(
      item,
      suppliers,
      allowLegacySupplierNameRepair
    );
    const supplier = findDemoSupplierById(
      suppliers,
      attached.restaurant_id,
      attached.supplier_id
    );
    return {
      ...attached,
      supplier_name: supplier?.display_name ?? attached.supplier_name
    };
  });
  const purchaseOrders = sourcePurchaseOrders.map((order) =>
    attachDemoSupplierIdentity(order, suppliers, allowLegacySupplierNameRepair)
  );
  const sourceAutonomyRules = Array.isArray(raw.autonomyRules)
    ? raw.autonomyRules
    : seeded.autonomyRules;
  const autonomyRules = sourceAutonomyRules.map((rule) => {
    const supplier = findDemoSupplierById(
      suppliers,
      rule.restaurantId,
      rule.supplierId
    ) ?? (allowLegacySupplierNameRepair && rule.supplierName
      ? findDemoSupplierByLegacyName(suppliers, rule.restaurantId, rule.supplierName)
      : null);
    return {
      ...rule,
      supplierId: supplier?.id ?? null,
      supplierName: supplier?.display_name ?? null
    };
  });
  const inputRecommendations = sourceRecommendations.map((recommendation) =>
    attachDemoSupplierIdentity(recommendation, suppliers, allowLegacySupplierNameRepair)
  );
  const newestPendingByItem = new Map<string, { recommendation: PurchaseRecommendation; index: number }>();

  inputRecommendations.forEach((recommendation, index) => {
    if (recommendation.status !== "pending") return;
    const key = `${recommendation.restaurant_id}\u0000${recommendation.inventory_item_id}`;
    const current = newestPendingByItem.get(key);
    if (
      !current ||
      recommendation.created_at.localeCompare(current.recommendation.created_at) > 0 ||
      (recommendation.created_at === current.recommendation.created_at && index > current.index)
    ) {
      newestPendingByItem.set(key, { recommendation, index });
    }
  });

  const retained = inputRecommendations.filter((recommendation, index) => {
    if (recommendation.status !== "pending") return true;
    const key = `${recommendation.restaurant_id}\u0000${recommendation.inventory_item_id}`;
    return newestPendingByItem.get(key)?.index === index;
  });
  const seenIds = new Set<string>();
  const purchaseRecommendations = retained.map((recommendation, index) => {
    const baseId = recommendation.id?.trim() || `rec_legacy_${index + 1}`;
    let id = baseId;
    let collision = 1;
    while (seenIds.has(id)) {
      id = `${baseId}_v2_${collision}`;
      collision += 1;
    }
    seenIds.add(id);

    const linkedOrder = findLegacyRecommendationOrder(
      recommendation,
      supplierOrders,
      typeof recommendation.supplier_order_id === "string" ? recommendation.supplier_order_id : null
    );
    return {
      ...recommendation,
      id,
      supplier_order_id: linkedOrder?.id ?? null
    };
  });

  const upgradingEmptyPurchaseLines =
    (raw.schema_version == null || raw.schema_version < 15) &&
    (!Array.isArray(raw.purchaseLines) || raw.purchaseLines.length === 0);
  const purchaseLines = upgradingEmptyPurchaseLines
    ? seeded.purchaseLines
    : Array.isArray(raw.purchaseLines)
      ? raw.purchaseLines
      : seeded.purchaseLines;
  const sourceActivityEvents = Array.isArray(raw.activityEvents)
    ? raw.activityEvents
    : seeded.activityEvents;
  const activityEvents = upgradingEmptyPurchaseLines
    ? mergeSeededPurchaseLineActivity(sourceActivityEvents, seeded.activityEvents)
    : sourceActivityEvents;

  const state: DemoState = {
    ...seeded,
    ...raw,
    schema_version: 15,
    restaurants,
    users: raw.users ?? seeded.users,
    suppliers,
    posSales: raw.posSales ?? seeded.posSales,
    inventoryItems,
    menuItemIngredients: raw.menuItemIngredients ?? seeded.menuItemIngredients,
    purchaseRecommendations,
    supplierOrders,
    insights: raw.insights ?? seeded.insights,
    posIntegrations: raw.posIntegrations ?? seeded.posIntegrations,
    salesImports: raw.salesImports ?? seeded.salesImports,
    supplierItems,
    purchaseOrders,
    aiInsights: raw.aiInsights ?? seeded.aiInsights,
    auditLogs: raw.auditLogs ?? seeded.auditLogs,
    operationalFindingDecisions:
      raw.operationalFindingDecisions ?? seeded.operationalFindingDecisions,
    purchaseDecisionEvents: Array.isArray(raw.purchaseDecisionEvents)
      ? raw.purchaseDecisionEvents
      : seeded.purchaseDecisionEvents,
    purchaseLines,
    purchaseLineItemLinks: Array.isArray(raw.purchaseLineItemLinks)
      ? raw.purchaseLineItemLinks
      : seeded.purchaseLineItemLinks,
    purchaseLineCreditAttachments: Array.isArray(raw.purchaseLineCreditAttachments)
      ? raw.purchaseLineCreditAttachments
      : seeded.purchaseLineCreditAttachments,
    purchaseLineItemKeyAliases: Array.isArray(raw.purchaseLineItemKeyAliases)
      ? raw.purchaseLineItemKeyAliases
      : seeded.purchaseLineItemKeyAliases,
    emailConnections: raw.emailConnections ?? seeded.emailConnections,
    supplierRecipients,
    activityEvents,
    restaurantMemories: Array.isArray(raw.restaurantMemories)
      ? raw.restaurantMemories
      : seeded.restaurantMemories,
    miseActions: Array.isArray(raw.miseActions) ? raw.miseActions : seeded.miseActions,
    supplierSendContentRevisions:
      raw.supplierSendContentRevisions &&
      typeof raw.supplierSendContentRevisions === "object" &&
      !Array.isArray(raw.supplierSendContentRevisions)
        ? Object.fromEntries(
            supplierOrders.map((order) => {
              const candidate = raw.supplierSendContentRevisions?.[order.id];
              return [
                order.id,
                typeof candidate === "number" && Number.isInteger(candidate) && candidate > 0
                  ? candidate
                  : 1
              ];
            })
          )
        : Object.fromEntries(supplierOrders.map((order) => [order.id, 1])),
    autonomyRules,
    actionOutcomes: Array.isArray(raw.actionOutcomes) ? raw.actionOutcomes : seeded.actionOutcomes,
    inventoryEvents:
      Array.isArray(raw.inventoryEvents) &&
      !(usesReferenceDataset && raw.inventoryEvents.length === 0)
        ? ensureDemoPhysicalCountEvents(
            raw.inventoryEvents,
            inventoryItems,
            raw.schema_version == null || raw.schema_version < 14
              ? seeded.inventoryEvents
              : []
          )
        : seeded.inventoryEvents,
    storageLocations: Array.isArray(raw.storageLocations)
      ? raw.storageLocations
      : seeded.storageLocations,
    inventoryLocationBalances: Array.isArray(raw.inventoryLocationBalances)
      ? raw.inventoryLocationBalances
      : seeded.inventoryLocationBalances,
    inventoryCountSessions: Array.isArray(raw.inventoryCountSessions)
      ? raw.inventoryCountSessions
      : seeded.inventoryCountSessions,
    supplierOrderConfirmations: Array.isArray(raw.supplierOrderConfirmations)
      ? raw.supplierOrderConfirmations
      : seeded.supplierOrderConfirmations,
    supplierDeliveries: Array.isArray(raw.supplierDeliveries)
      ? raw.supplierDeliveries
      : seeded.supplierDeliveries,
    supplierDeliveryItems: Array.isArray(raw.supplierDeliveryItems)
      ? raw.supplierDeliveryItems
      : seeded.supplierDeliveryItems,
    restaurantTasks: Array.isArray(raw.restaurantTasks)
      ? raw.restaurantTasks
      : seeded.restaurantTasks,
    recalculationRuns: Array.isArray(raw.recalculationRuns)
      ? raw.recalculationRuns
      : seeded.recalculationRuns,
    currentRestaurantId: raw.currentRestaurantId ?? seeded.currentRestaurantId,
    posProvider: raw.posProvider ?? seeded.posProvider,
    posConnectedAt: raw.posConnectedAt ?? seeded.posConnectedAt
  };

  return {
    state,
    migrated:
      raw.schema_version !== 15 ||
      upgradingEmptyPurchaseLines ||
      !Array.isArray(raw.suppliers) ||
      JSON.stringify(raw.suppliers ?? []) !== JSON.stringify(suppliers) ||
      sourceInventoryItems.some(
        (item, index) =>
          item.supplier_id !== inventoryItems[index]?.supplier_id ||
          item.supplier_name !== inventoryItems[index]?.supplier_name
      ) ||
      sourceRecommendations.some(
        (recommendation, index) =>
          recommendation.supplier_id !== inputRecommendations[index]?.supplier_id
      ) ||
      sourceSupplierOrders.some(
        (order, index) => order.supplier_id !== supplierOrders[index]?.supplier_id
      ) ||
      sourceSupplierRecipients.some(
        (recipient, index) =>
          recipient.supplier_id !== supplierRecipients[index]?.supplier_id ||
          recipient.supplier_name !== supplierRecipients[index]?.supplier_name
      ) ||
      sourceAutonomyRules.some(
        (rule, index) => rule.supplierId !== autonomyRules[index]?.supplierId
      ) ||
      retained.length !== inputRecommendations.length ||
      purchaseRecommendations.some((recommendation, index) => recommendation.id !== retained[index]?.id) ||
      supplierOrders.some((order, index) => order.operator_note !== raw.supplierOrders?.[index]?.operator_note) ||
      !Array.isArray(raw.activityEvents) ||
      !Array.isArray(raw.restaurantMemories) ||
      !raw.supplierSendContentRevisions ||
      !Array.isArray(raw.actionOutcomes) ||
      !Array.isArray(raw.inventoryEvents) ||
      !Array.isArray(raw.inventoryCountSessions) ||
      !Array.isArray(raw.supplierOrderConfirmations) ||
      (usesReferenceDataset && raw.inventoryEvents.length === 0 && seeded.inventoryEvents.length > 0) ||
      !Array.isArray(raw.storageLocations) ||
      !Array.isArray(raw.inventoryLocationBalances) ||
      !Array.isArray(raw.supplierDeliveries) ||
      !Array.isArray(raw.supplierDeliveryItems) ||
      !Array.isArray(raw.restaurantTasks) ||
      !Array.isArray(raw.recalculationRuns) ||
      !Array.isArray(raw.purchaseDecisionEvents) ||
      !Array.isArray(raw.purchaseLines)
  };
}

function mergeSeededPurchaseLineActivity(
  existing: readonly ActivityEvent[],
  seeded: readonly ActivityEvent[]
) {
  const keys = new Set(
    existing.map((event) => {
      const key = event.metadata?.idempotencyKey;
      return typeof key === "string" ? key : event.id;
    })
  );
  const merged = [...existing];
  for (const event of seeded) {
    const key = typeof event.metadata?.idempotencyKey === "string"
      ? event.metadata.idempotencyKey
      : event.id;
    if (keys.has(key)) continue;
    keys.add(key);
    merged.push(event);
  }
  return merged;
}

function repairDemoSupplierCatalog(
  raw: StoredDemoState,
  seeded: DemoState,
  legacyRows: readonly { restaurant_id: string; supplier_name: string }[],
  allowLegacySupplierNameRepair: boolean
) {
  const fallbackNow =
    raw.restaurants?.[0]?.created_at ?? seeded.restaurants[0]?.created_at ?? new Date().toISOString();
  const retained: Supplier[] = [];
  const seenIds = new Set<string>();
  const seenNormalizedNames = new Set<string>();

  if (Array.isArray(raw.suppliers)) {
    for (const candidate of raw.suppliers) {
      try {
        const rebuilt = buildDemoSupplierCatalog(
          [{
            restaurantId: candidate.restaurant_id,
            displayName: candidate.display_name,
            createdAt: candidate.created_at
          }],
          fallbackNow
        )[0];
        if (!rebuilt || !isDemoSupplierId(candidate.id)) continue;
        const tenantNameKey = `${candidate.restaurant_id}\u0000${rebuilt.normalized_name}`;
        if (seenIds.has(candidate.id) || seenNormalizedNames.has(tenantNameKey)) continue;
        seenIds.add(candidate.id);
        seenNormalizedNames.add(tenantNameKey);
        retained.push({
          ...rebuilt,
          id: candidate.id,
          created_at: candidate.created_at ?? fallbackNow,
          updated_at: candidate.updated_at ?? candidate.created_at ?? fallbackNow
        });
      } catch {
        // A malformed local identity is not repaired into new authority.
      }
    }
  }

  const migrated = allowLegacySupplierNameRepair
    ? buildDemoSupplierCatalog(
        legacyRows.map((row) => ({
          restaurantId: row.restaurant_id,
          displayName: row.supplier_name,
          createdAt: "created_at" in row && typeof row.created_at === "string"
            ? row.created_at
            : fallbackNow
        })),
        fallbackNow
      )
    : [];
  for (const supplier of migrated) {
    const tenantNameKey = `${supplier.restaurant_id}\u0000${supplier.normalized_name}`;
    if (seenIds.has(supplier.id) || seenNormalizedNames.has(tenantNameKey)) continue;
    seenIds.add(supplier.id);
    seenNormalizedNames.add(tenantNameKey);
    retained.push(supplier);
  }

  // A seeded state is already v12. Fall back to its catalog only when an old
  // empty workspace contains no usable supplier-bearing data.
  if (allowLegacySupplierNameRepair && retained.length === 0) {
    for (const supplier of seeded.suppliers) {
      const tenantNameKey = `${supplier.restaurant_id}\u0000${supplier.normalized_name}`;
      if (seenIds.has(supplier.id) || seenNormalizedNames.has(tenantNameKey)) continue;
      retained.push(supplier);
      seenIds.add(supplier.id);
      seenNormalizedNames.add(tenantNameKey);
    }
  }
  return retained;
}

function attachDemoSupplierIdentity<
  TRow extends {
    restaurant_id: string;
    supplier_name: string;
    supplier_id?: string | null;
  }
>(
  row: TRow,
  suppliers: readonly Supplier[],
  allowLegacySupplierNameRepair: boolean
): TRow & { supplier_id: string } {
  const existing = findDemoSupplierById(suppliers, row.restaurant_id, row.supplier_id);
  const migrated = existing ?? (allowLegacySupplierNameRepair
    ? findDemoSupplierByLegacyName(suppliers, row.restaurant_id, row.supplier_name)
    : null);
  return { ...row, supplier_id: migrated?.id ?? "" };
}

function findLegacyRecommendationOrder(
  recommendation: PurchaseRecommendation,
  orders: SupplierOrder[],
  existingOrderId: string | null
) {
  if (recommendation.status === "pending" || recommendation.status === "dismissed") return null;
  const eligibleStatuses = recommendation.status === "approved" ? ["draft"] : ["sent", "completed"];
  const existing = orders.find(
    (order) =>
      order.id === existingOrderId &&
      order.restaurant_id === recommendation.restaurant_id &&
      order.supplier_id === recommendation.supplier_id &&
      eligibleStatuses.includes(order.status)
  );
  if (existing) return existing;
  return orders
    .filter((order) => order.restaurant_id === recommendation.restaurant_id)
    .filter((order) => order.supplier_id === recommendation.supplier_id)
    .filter((order) => eligibleStatuses.includes(order.status))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
}

export function applyDemoSetupProfile(state: DemoState, setupProfile?: DemoSetupProfile) {
  if (!setupProfile) return state;

  applyRecipeBaselineText(state, setupProfile.recipeBaselineText);
  applyImportedPosSales(state, setupProfile.posSales);

  const inventoryItemNames = normalizeSetupList(setupProfile.inventoryItemNames);
  inventoryItemNames.forEach((itemName, index) => {
    const item = state.inventoryItems[index];
    if (item) item.item_name = itemName;
  });

  const supplierNames = normalizeSetupList(setupProfile.supplierNames);
  if (supplierNames.length > 0) {
    const now = new Date().toISOString();
    const configuredSuppliers = supplierNames.map((displayName) => {
      const existing = findDemoSupplierByLegacyName(
        state.suppliers,
        DEMO_RESTAURANT_ID,
        displayName
      );
      if (existing) return existing;
      const created = buildDemoSupplierCatalog(
        [{ restaurantId: DEMO_RESTAURANT_ID, displayName, createdAt: now }],
        now
      )[0];
      if (!created) throw new Error("Enter a valid supplier name.");
      state.suppliers.push(created);
      return created;
    });
    state.inventoryItems.forEach((item, index) => {
      const supplier = configuredSuppliers[index % configuredSuppliers.length]!;
      item.supplier_id = supplier.id;
      item.supplier_name = supplier.display_name;
    });
    state.supplierItems.forEach((item, index) => {
      const supplier = configuredSuppliers[index % configuredSuppliers.length]!;
      item.supplier_id = supplier.id;
      item.supplier_name = supplier.display_name;
    });
    state.supplierRecipients = configuredSuppliers.map((supplier, index) => ({
      id: `recipient_${index}`,
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplier.id,
      supplier_name: supplier.display_name,
      email: null,
      created_at: now,
      updated_at: now
    }));
    const restaurant = state.restaurants[0];
    if (restaurant) {
      restaurant.operational_profile = {
        ...restaurant.operational_profile,
        primarySuppliers: supplierNames
      };
    }
  }

  return state;
}

function applyImportedPosSales(state: DemoState, posSales?: SetupPosSaleDraft[]) {
  if (!posSales || posSales.length === 0) return;

  const createdAt = new Date().toISOString();
  state.posSales = posSales.map((entry, index) =>
    sale(
      `custom_pos_sale_${index + 1}`,
      entry.saleDate,
      entry.itemName,
      entry.category,
      entry.quantitySold,
      entry.grossSales,
      "Manual CSV Upload",
      createdAt
    )
  );
  state.salesImports = [
    {
      id: "custom_sales_import_1",
      restaurant_id: DEMO_RESTAURANT_ID,
      pos_integration_id: state.posIntegrations[0]?.id ?? null,
      import_type: "csv_upload",
      status: "completed",
      source_file_name: null,
      records_processed: posSales.length,
      error_message: null,
      metadata: {
        source: "setup_onboarding",
        storage_status: "rows_only",
        raw_file_stored: false
      },
      imported_at: createdAt
    }
  ];
}

function applyDemoPreset(
  state: DemoState,
  provider: PosProvider | null,
  createdAt: string,
  preset?: DemoPreset,
  nowDate = new Date()
) {
  if (preset !== DEMO_DATASET.id) return state;
  return applyDefaultDemoDataset(state, provider, createdAt, nowDate);
}

/**
 * Fail closed before demo reference-dataset sales/delivery calendar days can
 * silently invent a UTC or America/New_York day. Emptiness uses `.trim()` only
 * as a Boolean gate; Intl validates the raw IANA value so Unicode padding
 * cannot invent a usable restaurant timezone. Do not default omitted zones to
 * `DEMO_RESTAURANT_TIME_ZONE` or `"UTC"`.
 */
function requireRestaurantTimeZoneForDemoDataset(
  timeZone: string | undefined
): string {
  if (typeof timeZone !== "string" || !timeZone.trim()) {
    throw new Error("Demo dataset rebuild requires a restaurant timezone.");
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
  } catch {
    throw new Error("Demo dataset rebuild requires a valid restaurant timezone.");
  }
  return timeZone;
}

export function applyDefaultDemoDataset(
  state: DemoState,
  provider: PosProvider | null,
  createdAt: string,
  nowDate: Date
) {
  // Fail closed before `?? DEMO_RESTAURANT_TIME_ZONE` can invent
  // America/New_York, and before omitted / empty / Unicode-padded / invalid
  // restaurant timezones reach dating helpers for reference-dataset sales and
  // delivery history. Tip already fail-closes toDateKeyInTimeZone; this gate
  // keeps applyDefaultDemoDataset from inventing a DEMO zone on its own.
  const timeZone = requireRestaurantTimeZoneForDemoDataset(
    state.restaurants[0]?.timezone
  );
  const today = toDateKeyInTimeZone(nowDate, timeZone);
  const tomorrow = toDateKeyInTimeZone(addDays(nowDate, 1), timeZone);
  const supplierId = (displayName: string) =>
    demoSupplierIdForLegacyName(DEMO_RESTAURANT_ID, displayName);
  const referenceSupplierNames = [
    "Metro Produce Supply",
    "Regional Protein Co.",
    "Pantry Wholesale"
  ];
  state.suppliers = buildDemoSupplierCatalog(
    referenceSupplierNames.map((displayName) => ({
      restaurantId: DEMO_RESTAURANT_ID,
      displayName,
      createdAt
    })),
    createdAt
  );
  const restaurant = state.restaurants[0];
  if (restaurant) {
    restaurant.name = DEMO_DATASET.restaurant.name;
    restaurant.address = "100 Demo Avenue";
    restaurant.cuisine_type = DEMO_DATASET.restaurant.cuisineType;
    restaurant.brand_color = "#EF1D18";
    restaurant.accent_color = "#EF1D18";
    restaurant.service_style = "fast_casual";
    restaurant.timezone = DEMO_DATASET.restaurant.timezone;
    restaurant.currency = "USD";
    restaurant.operational_profile = {
      serviceStyle: "fast_casual",
      orderCadence: ["Monday", "Thursday", "Saturday"],
      prepWindows: ["9:00 AM wok prep", "3:30 PM dinner reset", "9:45 PM close count"],
      primarySuppliers: ["Metro Produce Supply", "Regional Protein Co.", "Pantry Wholesale"],
      inventoryReviewDays: ["Monday", "Thursday", "Saturday"],
      notes:
        "Lunch pickup and dinner rush with wok proteins, rice, dumplings, and produce checked before peak service."
    };
  }

  const user = state.users[0];
  if (user) {
    user.name = DEMO_DATASET.user.name;
    user.email = DEMO_DATASET.user.email;
  }

  const itemUpdates: Record<string, Partial<InventoryItem>> = {
    [itemIds.chicken]: {
      item_name: "Chicken thigh",
      category: "Protein",
      unit: "lbs",
      current_quantity: 140,
      par_level: 500,
      reorder_threshold: 200,
      estimated_unit_cost: 3.65,
      supplier_id: supplierId("Regional Protein Co."),
      supplier_name: "Regional Protein Co."
    },
    [itemIds.eggs]: {
      item_name: "Eggs",
      category: "Dairy",
      unit: "units",
      current_quantity: 1800,
      par_level: 1500,
      reorder_threshold: 600,
      estimated_unit_cost: 0.24,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale"
    },
    [itemIds.rice]: {
      item_name: "Jasmine rice",
      category: "Dry goods",
      unit: "lbs",
      current_quantity: 750,
      par_level: 600,
      reorder_threshold: 250,
      estimated_unit_cost: 0.95,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale"
    },
    [itemIds.lettuce]: {
      item_name: "Napa cabbage",
      category: "Produce",
      unit: "heads",
      current_quantity: 14,
      par_level: 46,
      reorder_threshold: 18,
shelf_life_days: 5,
      safety_stock: 18,
      estimated_unit_cost: 2.1,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply"
    },
    [itemIds.tomatoes]: {
      item_name: "Bell peppers",
      category: "Produce",
      unit: "lbs",
      current_quantity: 250,
      par_level: 200,
      reorder_threshold: 90,
shelf_life_days: 7,
      safety_stock: 90,
      estimated_unit_cost: 2.35,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply"
    },
    [itemIds.beef]: {
      item_name: "Beef strips",
      category: "Protein",
      unit: "lbs",
      current_quantity: 140,
      par_level: 140,
      reorder_threshold: 70,
      estimated_unit_cost: 5.45,
      supplier_id: supplierId("Regional Protein Co."),
      supplier_name: "Regional Protein Co."
    },
    [itemIds.pancakeMix]: {
      item_name: "Dumpling wrappers",
      category: "Dry goods",
      unit: "packs",
      current_quantity: 230,
      par_level: 180,
      reorder_threshold: 80,
      estimated_unit_cost: 2.2,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale"
    }
  };

  state.inventoryItems = state.inventoryItems.map((item) => {
    const updates = itemUpdates[item.id];
    const nextUnit = updates?.unit;
    const unitChanged =
      typeof nextUnit === "string" && nextUnit.trim() !== "" && nextUnit !== item.unit;
    // Soft-seq: preset renames that change the purchase unit must drop the
    // previous auto-verified mapping so withVerifiedDemoCanonicalUnits can
    // re-seed from the new unit. Tip/operator verify results still stick on
    // repair because that path does not clear verification first.
    const base = unitChanged
      ? {
          ...item,
          ...updates,
          canonical_unit: null,
          canonical_quantity_per_unit: null,
          canonical_unit_verification_status: "draft" as const,
          canonical_unit_verified_at: null,
          canonical_unit_verified_by: null,
          last_updated: createdAt
        }
      : {
          ...item,
          ...updates,
          last_updated: createdAt
        };
    return withVerifiedDemoCanonicalUnits(base);
  });

  state.menuItemIngredients = [
    ingredient("00000000-0000-4000-8000-000000000201", "General Tso Chicken", itemIds.chicken, 0.42, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000202", "General Tso Chicken", itemIds.rice, 0.24, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000203", "General Tso Chicken", itemIds.tomatoes, 0.12, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000204", "Orange Chicken", itemIds.chicken, 0.38, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000205", "Orange Chicken", itemIds.rice, 0.25, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000206", "Beef Lo Mein", itemIds.beef, 0.32, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000207", "Beef Lo Mein", itemIds.tomatoes, 0.16, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000208", "Pork Fried Rice", itemIds.rice, 0.34, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000209", "Pork Fried Rice", itemIds.eggs, 1.5, "units"),
    ingredient("00000000-0000-4000-8000-000000000210", "Dumplings", itemIds.pancakeMix, 0.33, "packs"),
    ingredient("00000000-0000-4000-8000-000000000211", "Dumplings", itemIds.chicken, 0.18, "lbs"),
    ingredient("00000000-0000-4000-8000-000000000212", "Egg Drop Soup", itemIds.eggs, 2, "units")
  ];

  state.posSales = [
    ...buildDefaultDemoCurrentSales(today, "Demo POS", createdAt),
    ...buildDefaultDemoWeeklySales("Demo POS", createdAt, nowDate, timeZone)
  ];

  state.inventoryEvents = [
    ...seedDemoPhysicalCountEvents(state.inventoryItems, nowDate),
    demoInventoryEvent({
      id: "demo-waste-peppers-1",
      sequence: state.inventoryItems.length + 1,
      inventoryItemId: itemIds.tomatoes,
      quantity: 1800,
      canonicalUnit: "g",
      effectiveAt: addDays(nowDate, -5).toISOString(),
      note: "Trim and soft peppers after weekend prep."
    }),
    demoInventoryEvent({
      id: "demo-waste-chicken-1",
      sequence: state.inventoryItems.length + 2,
      inventoryItemId: itemIds.chicken,
      quantity: 900,
      canonicalUnit: "g",
      effectiveAt: addDays(nowDate, -3).toISOString(),
      note: "Trim loss during protein prep."
    }),
    demoInventoryEvent({
      id: "demo-waste-peppers-2",
      sequence: state.inventoryItems.length + 3,
      inventoryItemId: itemIds.tomatoes,
      quantity: 1200,
      canonicalUnit: "g",
      effectiveAt: addDays(nowDate, -2).toISOString(),
      note: "Repeated trim loss at close."
    }),
    demoInventoryEvent({
      id: "demo-waste-rice-1",
      sequence: state.inventoryItems.length + 4,
      inventoryItemId: itemIds.rice,
      quantity: 2000,
      canonicalUnit: "g",
      effectiveAt: addDays(nowDate, -1).toISOString(),
      note: "Overcooked batch discarded at close."
    }),
    demoInventoryEvent({
      id: "demo-waste-chicken-prior",
      sequence: state.inventoryItems.length + 5,
      inventoryItemId: itemIds.chicken,
      quantity: 1000,
      canonicalUnit: "g",
      effectiveAt: addDays(nowDate, -10).toISOString(),
      note: "Prior-week trim loss."
    })
  ];

  state.supplierOrders = [
    {
      id: "00000000-0000-4000-8000-000000000601",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      order_message:
        `Order draft for Metro Produce Supply\n\nBell peppers - 24 lbs\nNapa cabbage - 18 heads\n\nDelivery requested: Tomorrow morning\n\nNotes:\nRecommended from ${DEMO_DATASET.restaurant.name}'s current dinner pace and close-count levels.`,
      operator_note:
        `Recommended from ${DEMO_DATASET.restaurant.name}'s current dinner pace and close-count levels.`,
      status: "draft",
      delivery_date: tomorrow,
      created_at: createdAt
    },
    {
      id: "00000000-0000-4000-8000-000000000602",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      order_message:
        "Order draft for Pantry Wholesale\n\nJasmine Rice - 80 lb\nDumpling Wrappers - 24 packs\nSoy Sauce - 6 gal\nSesame Oil - 4 gal\n\nDelivery requested: Today\n\nNotes:\nPantry order drafted from weekly usage and par targets.",
      operator_note: null,
      status: "sent",
      delivery_date: today,
      created_at: addDays(nowDate, -1).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000603",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      order_message: "Recorded pantry order: Jasmine rice - 80 lb",
      operator_note: null,
      status: "completed",
      delivery_date: toDateKeyInTimeZone(addDays(nowDate, -14), timeZone),
      created_at: addDays(nowDate, -15).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000604",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      order_message: "Recorded pantry order: Dumpling wrappers - 24 packs",
      operator_note: null,
      status: "completed",
      delivery_date: toDateKeyInTimeZone(addDays(nowDate, -7), timeZone),
      created_at: addDays(nowDate, -8).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000605",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      order_message: "Recorded produce order: Napa cabbage - 18 head",
      operator_note: "Review the short cabbage delivery.",
      status: "completed",
      delivery_date: toDateKeyInTimeZone(addDays(nowDate, -5), timeZone),
      created_at: addDays(nowDate, -6).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000606",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      order_message: "Recorded produce order: Bell peppers - 24 lb",
      operator_note: null,
      status: "completed",
      delivery_date: toDateKeyInTimeZone(addDays(nowDate, -12), timeZone),
      created_at: addDays(nowDate, -13).toISOString()
    }
  ];

  const rescheduleAt = addDays(nowDate, 2).toISOString();
  state.supplierOrderConfirmations = [
    {
      id: "00000000-0000-4000-8000-000000000c01",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_order_id: "00000000-0000-4000-8000-000000000602",
      confirmation_status: "changed",
      confirmation_reference: "PO-DEMO-602",
      expected_delivery_at: rescheduleAt,
      received_at: addDays(nowDate, -1).toISOString(),
      source: "demo_seed",
      idempotency_key: "demo_confirmation:00000000-0000-4000-8000-000000000602",
      created_at: addDays(nowDate, -1).toISOString()
    }
  ];

  state.supplierDeliveries = [
    {
      id: "00000000-0000-4000-8000-000000000d01",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_order_id: "00000000-0000-4000-8000-000000000603",
      status: "received",
      received_at: addDays(nowDate, -14).toISOString(),
      client_delivery_id: "demo-delivery-pantry-1",
      notes: null,
      created_at: addDays(nowDate, -14).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000d02",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_order_id: "00000000-0000-4000-8000-000000000604",
      status: "received",
      received_at: addDays(nowDate, -7).toISOString(),
      client_delivery_id: "demo-delivery-pantry-2",
      notes: null,
      created_at: addDays(nowDate, -7).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000d03",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_order_id: "00000000-0000-4000-8000-000000000605",
      status: "discrepancy",
      received_at: addDays(nowDate, -4).toISOString(),
      client_delivery_id: "demo-delivery-metro-1",
      notes: "Three heads were missing from the delivery.",
      created_at: addDays(nowDate, -4).toISOString()
    },
    {
      id: "00000000-0000-4000-8000-000000000d04",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_order_id: "00000000-0000-4000-8000-000000000606",
      status: "received",
      received_at: addDays(nowDate, -12).toISOString(),
      client_delivery_id: "demo-delivery-metro-2",
      notes: null,
      created_at: addDays(nowDate, -12).toISOString()
    }
  ];

  state.supplierDeliveryItems = [
    {
      id: "00000000-0000-4000-8000-000000000e01",
      restaurant_id: DEMO_RESTAURANT_ID,
      delivery_id: "00000000-0000-4000-8000-000000000d01",
      inventory_item_id: itemIds.rice,
      ordered_quantity: 80,
      received_quantity: 80,
      damaged_quantity: 0,
      missing_quantity: 0,
      canonical_unit: "g"
    },
    {
      id: "00000000-0000-4000-8000-000000000e02",
      restaurant_id: DEMO_RESTAURANT_ID,
      delivery_id: "00000000-0000-4000-8000-000000000d02",
      inventory_item_id: itemIds.pancakeMix,
      ordered_quantity: 24,
      received_quantity: 24,
      damaged_quantity: 0,
      missing_quantity: 0,
      canonical_unit: "each"
    },
    {
      id: "00000000-0000-4000-8000-000000000e03",
      restaurant_id: DEMO_RESTAURANT_ID,
      delivery_id: "00000000-0000-4000-8000-000000000d03",
      inventory_item_id: itemIds.lettuce,
      ordered_quantity: 18,
      received_quantity: 15,
      damaged_quantity: 0,
      missing_quantity: 3,
      canonical_unit: "each"
    },
    {
      id: "00000000-0000-4000-8000-000000000e04",
      restaurant_id: DEMO_RESTAURANT_ID,
      delivery_id: "00000000-0000-4000-8000-000000000d04",
      inventory_item_id: itemIds.tomatoes,
      ordered_quantity: 24,
      received_quantity: 24,
      damaged_quantity: 0,
      missing_quantity: 0,
      canonical_unit: "g"
    }
  ];

  const sentOrderCreatedAt = addDays(nowDate, -1).toISOString();
  state.purchaseRecommendations = [
    {
      id: "00000000-0000-4000-8000-000000000501",
      restaurant_id: DEMO_RESTAURANT_ID,
      inventory_item_id: itemIds.lettuce,
      item_name: "Napa cabbage",
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      recommended_quantity: 18,
      unit: "heads",
      reason: "Included in the current produce draft.",
      urgency: "medium",
      status: "approved",
      supplier_order_id: "00000000-0000-4000-8000-000000000601",
      created_at: createdAt
    },
    {
      id: "00000000-0000-4000-8000-000000000502",
      restaurant_id: DEMO_RESTAURANT_ID,
      inventory_item_id: itemIds.tomatoes,
      item_name: "Bell peppers",
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      recommended_quantity: 24,
      unit: "lbs",
      reason: "Included in the current produce draft.",
      urgency: "medium",
      status: "approved",
      supplier_order_id: "00000000-0000-4000-8000-000000000601",
      created_at: createdAt
    },
    {
      id: "00000000-0000-4000-8000-000000000503",
      restaurant_id: DEMO_RESTAURANT_ID,
      inventory_item_id: itemIds.rice,
      item_name: "Jasmine rice",
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      recommended_quantity: 80,
      unit: "lbs",
      reason: "Included in the sent pantry order.",
      urgency: "medium",
      status: "ordered",
      supplier_order_id: "00000000-0000-4000-8000-000000000602",
      created_at: sentOrderCreatedAt
    },
    {
      id: "00000000-0000-4000-8000-000000000504",
      restaurant_id: DEMO_RESTAURANT_ID,
      inventory_item_id: itemIds.pancakeMix,
      item_name: "Dumpling wrappers",
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      recommended_quantity: 24,
      unit: "packs",
      reason: "Included in the sent pantry order.",
      urgency: "medium",
      status: "ordered",
      supplier_order_id: "00000000-0000-4000-8000-000000000602",
      created_at: sentOrderCreatedAt
    }
  ];

  state.supplierItems = state.inventoryItems.map((item, index) => ({
    id: `00000000-0000-4000-8000-0000000008${String(index).padStart(2, "0")}`,
    restaurant_id: DEMO_RESTAURANT_ID,
    supplier_id: item.supplier_id,
    supplier_name: item.supplier_name,
    supplier_sku: null,
    item_name: item.item_name,
    unit: item.unit,
    pack_size: item.unit === "lbs" ? "10 lb case" : item.unit === "packs" ? "12 pack case" : null,
    estimated_unit_cost: item.estimated_unit_cost,
    preferred: true,
    created_at: createdAt,
    updated_at: createdAt
  }));

  state.supplierRecipients = [
    {
      id: "00000000-0000-4000-8000-000000000b01",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Metro Produce Supply"),
      supplier_name: "Metro Produce Supply",
      email: "orders@metroproduce.example",
      created_at: createdAt,
      updated_at: createdAt
    },
    {
      id: "00000000-0000-4000-8000-000000000b02",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Regional Protein Co."),
      supplier_name: "Regional Protein Co.",
      email: "orders@regionalprotein.example",
      created_at: createdAt,
      updated_at: createdAt
    },
    {
      id: "00000000-0000-4000-8000-000000000b03",
      restaurant_id: DEMO_RESTAURANT_ID,
      supplier_id: supplierId("Pantry Wholesale"),
      supplier_name: "Pantry Wholesale",
      email: null,
      created_at: createdAt,
      updated_at: createdAt
    }
  ];

  state.salesImports = [
    {
      id: "00000000-0000-4000-8000-000000000711",
      restaurant_id: DEMO_RESTAURANT_ID,
      pos_integration_id: "00000000-0000-4000-8000-000000000701",
      import_type: "pos_sync",
      status: "completed",
      source_file_name: null,
      records_processed: state.posSales.length,
      error_message: null,
      metadata: { provider: provider ?? "Demo POS", preset: DEMO_DATASET.id, week_span: 52 },
      imported_at: createdAt
    }
  ];

  state.auditLogs = [
    {
      id: "00000000-0000-4000-8000-000000000901",
      restaurant_id: DEMO_RESTAURANT_ID,
      actor_user_id: DEMO_USER_ID,
      action: "demo_seeded",
      entity_table: "restaurants",
      entity_id: DEMO_RESTAURANT_ID,
      metadata: { provider: provider ?? "Demo POS", preset: DEMO_DATASET.id, deterministic: true },
      created_at: createdAt
    }
  ];

  return state;
}

function buildDefaultDemoCurrentSales(today: string, sourcePos: string, createdAt: string) {
  return [
    sale("00000000-0000-4000-8000-000000000301", today, "General Tso Chicken", "Entrees", 146, 2263, sourcePos, createdAt),
    sale("00000000-0000-4000-8000-000000000302", today, "Orange Chicken", "Entrees", 124, 1829, sourcePos, createdAt),
    sale("00000000-0000-4000-8000-000000000303", today, "Beef Lo Mein", "Noodles", 106, 1404, sourcePos, createdAt),
    sale("00000000-0000-4000-8000-000000000304", today, "Pork Fried Rice", "Rice", 98, 1225, sourcePos, createdAt),
    sale("00000000-0000-4000-8000-000000000305", today, "Dumplings", "Dim Sum", 88, 858, sourcePos, createdAt),
    sale("00000000-0000-4000-8000-000000000306", today, "Egg Drop Soup", "Soup", 58, 319, sourcePos, createdAt)
  ];
}

function buildDefaultDemoWeeklySales(sourcePos: string, createdAt: string, nowDate: Date, timeZone: string) {
  const menu = [
    { name: "General Tso Chicken", category: "Entrees", base: 560, price: 15.5 },
    { name: "Orange Chicken", category: "Entrees", base: 500, price: 14.75 },
    { name: "Beef Lo Mein", category: "Noodles", base: 390, price: 13.25 },
    { name: "Pork Fried Rice", category: "Rice", base: 420, price: 12.5 },
    { name: "Dumplings", category: "Dim Sum", base: 320, price: 9.75 },
    { name: "Egg Drop Soup", category: "Soup", base: 230, price: 5.5 }
  ];
  const sales: PosSale[] = [];

  for (let weekOffset = 52; weekOffset >= 1; weekOffset -= 1) {
    const weekIndex = 52 - weekOffset;
    const saleDate = toDateKeyInTimeZone(addDays(nowDate, -7 * weekOffset), timeZone);
    const lunarLift = weekIndex >= 31 && weekIndex <= 35 ? 1.18 : 1;
    const winterLift = weekIndex <= 8 || weekIndex >= 45 ? 1.08 : 1;
    const summerDip = weekIndex >= 22 && weekIndex <= 30 ? 0.94 : 1;
    const momentum = 1 + weekIndex * 0.0045;
    // The most recent comparison service day is deliberately close to the
    // in-progress demo day so movement reads like a healthy +8%, not a crisis.
    // Older weeks retain their full scale for stable demand learning.
    const comparisonDayScale = weekOffset === 1 ? 0.178 : 1;

    menu.forEach((item, menuIndex) => {
      const deterministicNoise = ((weekIndex * 17 + menuIndex * 11) % 15) - 7;
      const quantity = Math.max(
        12,
        Math.round(
          (item.base * lunarLift * winterLift * summerDip * momentum + deterministicNoise) * comparisonDayScale
        )
      );
      const gross = Math.round(quantity * item.price);
      sales.push(
        sale(
          `00000000-0000-4000-8000-${String(1000 + weekIndex * 10 + menuIndex).padStart(12, "0")}`,
          saleDate,
          item.name,
          item.category,
          quantity,
          gross,
          sourcePos,
          createdAt
        )
      );
    });
  }

  return sales;
}

function demoInventoryEvent(input: {
  id: string;
  sequence: number;
  inventoryItemId: string;
  quantity: number;
  canonicalUnit: InventoryEvent["canonicalUnit"];
  effectiveAt: string;
  note: string;
}): InventoryEvent {
  return {
    id: input.id,
    sequence: input.sequence,
    restaurantId: DEMO_RESTAURANT_ID,
    inventoryItemId: input.inventoryItemId,
    eventType: "waste",
    quantity: input.quantity,
    canonicalUnit: input.canonicalUnit,
    effectiveAt: input.effectiveAt,
    recordedAt: input.effectiveAt,
    actorUserId: DEMO_USER_ID,
    source: "demo_waste",
    sourceReference: null,
    reasonCode: "demo_closeout",
    clientEventId: `demo:${input.id}`,
    idempotencyKey: `demo_inventory:${input.id}`,
    supersedesEventId: null,
    metadata: { note: input.note, simulated: true }
  };
}

export function providerToIntegrationProvider(provider: PosProvider | null) {
  if (provider === "Square") return "square";
  if (provider === "Toast") return "toast";
  if (provider === "Clover") return "clover";
  if (provider === "Lightspeed") return "lightspeed";
  if (provider === "Manual CSV Upload") return "manual_csv";
  return "demo";
}

function normalizeSetupList(values?: string[]) {
  const seen = new Set<string>();
  return (values ?? [])
    .map((value) => value.trim())
    .filter(Boolean)
    .filter((value) => {
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function normalizeLookup(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bheads?\b/g, "head")
    .replace(/\bunits?\b/g, "unit")
    .replace(/\blbs?\b/g, "lb")
    .trim();
}

function findInventoryItemByName(items: InventoryItem[], ingredientName: string) {
  const lookup = normalizeLookup(ingredientName);
  return (
    items.find((item) => normalizeLookup(item.item_name) === lookup) ??
    items.find((item) => {
      const itemLookup = normalizeLookup(item.item_name);
      return itemLookup.includes(lookup) || lookup.includes(itemLookup);
    }) ??
    null
  );
}

function parseRecipeLine(line: string) {
  const [menuItemName, ingredientText] = line.split(":");
  if (!menuItemName || !ingredientText) return null;

  const ingredients = ingredientText
    .split(",")
    .map((entry) => entry.trim())
    .map((entry) => {
      const match = entry.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z]+)$/);
      if (!match) return null;
      return {
        itemName: match[1]!.trim(),
        quantity: Number(match[2]),
        unit: match[3]!.trim()
      };
    })
    .filter((entry): entry is { itemName: string; quantity: number; unit: string } =>
      Boolean(entry && Number.isFinite(entry.quantity) && entry.quantity > 0)
    );

  return {
    menuItemName: menuItemName.trim(),
    ingredients
  };
}

function customMappingId(lineIndex: number, ingredientIndex: number) {
  const numeric = 400 + lineIndex * 20 + ingredientIndex;
  return `00000000-0000-4000-8000-${String(numeric).padStart(12, "0")}`;
}

function applyRecipeBaselineText(state: DemoState, recipeBaselineText?: string) {
  if (!recipeBaselineText?.trim()) return;

  const parsedLines = recipeBaselineText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseRecipeLine)
    .filter((line): line is { menuItemName: string; ingredients: { itemName: string; quantity: number; unit: string }[] } =>
      Boolean(line && line.ingredients.length > 0)
    );

  parsedLines.forEach((line, lineIndex) => {
    const mappings = line.ingredients
      .map((ingredientEntry, ingredientIndex) => {
        const item = findInventoryItemByName(state.inventoryItems, ingredientEntry.itemName);
        if (!item) return null;
        return ingredient(
          customMappingId(lineIndex, ingredientIndex),
          line.menuItemName,
          item.id,
          ingredientEntry.quantity,
          ingredientEntry.unit
        );
      })
      .filter((mapping): mapping is MenuItemIngredient => Boolean(mapping));

    if (mappings.length === 0) return;
    state.menuItemIngredients = [
      ...state.menuItemIngredients.filter((mapping) => mapping.menu_item_name !== line.menuItemName),
      ...mappings
    ];
  });
}

function ingredient(
  id: string,
  menuItemName: string,
  inventoryItemId: string,
  quantity: number,
  unit: string
): MenuItemIngredient {
  return {
    id,
    restaurant_id: DEMO_RESTAURANT_ID,
    menu_item_name: menuItemName,
    inventory_item_id: inventoryItemId,
    quantity_used_per_sale: quantity,
    unit
  };
}

function sale(
  id: string,
  saleDate: string,
  itemName: string,
  category: string,
  quantitySold: number,
  grossSales: number,
  sourcePos: string,
  createdAt: string
): PosSale {
  return {
    id,
    restaurant_id: DEMO_RESTAURANT_ID,
    sale_date: saleDate,
    sold_at: createdAt,
    item_name: itemName,
    category,
    quantity_sold: quantitySold,
    gross_sales: grossSales,
    net_sales: Math.round(grossSales * 0.93),
    source_pos: sourcePos,
    created_at: createdAt
  };
}

/** Exact mass multipliers matching `services/domain/operationalMapping.ts`. */
const DEMO_MASS_TO_GRAMS: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
  oz: 28.349523125,
  ounce: 28.349523125,
  ounces: 28.349523125,
  lb: 453.59237,
  lbs: 453.59237,
  pound: 453.59237,
  pounds: 453.59237
};

const DEMO_VOLUME_TO_ML: Record<string, number> = {
  ml: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  liter: 1000,
  liters: 1000
};

/**
 * Discrete purchase units that are themselves the counted inventory unit.
 * Heads and packs are verified as each@1 only when the product is inventoried
 * by that purchase unit (1 head / 1 pack counted as 1 each). Unknown units are
 * left unverified — never invent a conversion.
 */
const DEMO_DISCRETE_EACH_UNITS = new Set([
  "each",
  "ea",
  "unit",
  "units",
  "count",
  "head",
  "heads",
  "pack",
  "packs"
]);

function resolveDemoCanonicalForUnit(
  unitRaw: string
): { canonical_unit: "g" | "ml" | "each"; canonical_quantity_per_unit: number } | null {
  const unit = unitRaw.trim().toLowerCase();
  const massMultiplier = DEMO_MASS_TO_GRAMS[unit];
  if (massMultiplier !== undefined) {
    return { canonical_unit: "g", canonical_quantity_per_unit: massMultiplier };
  }
  const volumeMultiplier = DEMO_VOLUME_TO_ML[unit];
  if (volumeMultiplier !== undefined) {
    return { canonical_unit: "ml", canonical_quantity_per_unit: volumeMultiplier };
  }
  if (DEMO_DISCRETE_EACH_UNITS.has(unit)) {
    return { canonical_unit: "each", canonical_quantity_per_unit: 1 };
  }
  return null;
}

function withVerifiedDemoCanonicalUnits(item: InventoryItem): InventoryItem {
  const resolved = resolveDemoCanonicalForUnit(item.unit);
  if (!resolved) {
    // Unknown purchase units stay unverified. Clear a stale verification that
    // belonged to a previous unit so preset renames cannot keep mass metadata
    // on discrete packs/heads.
    if (item.canonical_unit_verification_status === "verified") {
      return {
        ...item,
        canonical_unit: null,
        canonical_quantity_per_unit: null,
        canonical_unit_verification_status: "draft",
        canonical_unit_verified_at: null,
        canonical_unit_verified_by: null
      };
    }
    return item;
  }

  // Soft-seq: preserve an existing verified mapping (including tip/operator
  // verifyInventoryItemCanonicalUnit results) across demo repair. Only fill
  // draft rows so pilot readiness canRecommend without inventing conversions.
  if (
    item.canonical_unit_verification_status === "verified" &&
    item.canonical_unit != null &&
    Number.isFinite(Number(item.canonical_quantity_per_unit)) &&
    Number(item.canonical_quantity_per_unit) > 0
  ) {
    return item;
  }

  return {
    ...item,
    canonical_unit: resolved.canonical_unit,
    canonical_quantity_per_unit: resolved.canonical_quantity_per_unit,
    canonical_unit_verification_status: "verified",
    canonical_unit_verified_at: item.last_updated,
    canonical_unit_verified_by: DEMO_USER_ID
  };
}

function seedDemoPhysicalCountEvents(
  items: readonly InventoryItem[],
  nowDate: Date
): InventoryEvent[] {
  const countedAt = new Date(nowDate.getTime() - 6 * 60 * 60 * 1000).toISOString();
  return items.map((item, index) => {
    const verified = withVerifiedDemoCanonicalUnits(item);
    const canonicalUnit =
      verified.canonical_unit === "ml" ? "ml" : verified.canonical_unit === "g" ? "g" : "each";
    const quantityPerUnit =
      Number.isFinite(verified.canonical_quantity_per_unit) &&
      Number(verified.canonical_quantity_per_unit) > 0
        ? Number(verified.canonical_quantity_per_unit)
        : 1;
    return {
      id: `demo-count-${item.id}`,
      sequence: index + 1,
      restaurantId: DEMO_RESTAURANT_ID,
      inventoryItemId: item.id,
      eventType: "count" as const,
      quantity: Math.max(0, item.current_quantity) * quantityPerUnit,
      canonicalUnit,
      effectiveAt: countedAt,
      recordedAt: countedAt,
      actorUserId: DEMO_USER_ID,
      source: "demo_count",
      sourceReference: null,
      reasonCode: null,
      clientEventId: `demo:count:${item.id}`,
      idempotencyKey: `demo_inventory:count:${item.id}`,
      supersedesEventId: null,
      metadata: {
        note: "Seeded opening physical count for the demo operating loop.",
        simulated: true
      }
    };
  });
}

/**
 * When upgrading older demo stores, retain operator waste/history and only add
 * missing physical-count rows required for pilot readiness.
 */
function ensureDemoPhysicalCountEvents(
  existing: readonly InventoryEvent[],
  items: readonly InventoryItem[],
  seeded: readonly InventoryEvent[]
): InventoryEvent[] {
  const countedItemIds = new Set(
    existing
      .filter((event) => event.eventType === "count")
      .map((event) => event.inventoryItemId)
  );
  const missingCounts = seeded.filter(
    (event) =>
      event.eventType === "count" &&
      items.some((item) => item.id === event.inventoryItemId) &&
      !countedItemIds.has(event.inventoryItemId)
  );
  if (missingCounts.length === 0) return [...existing];
  const maxSequence = existing.reduce(
    (maximum, event) => Math.max(maximum, event.sequence),
    0
  );
  return [
    ...existing,
    ...missingCounts.map((event, index) => ({
      ...event,
      sequence: maxSequence + index + 1
    }))
  ];
}
