import type {
  InsightPresentationDescriptor,
  LearningMemoryPresentationDescriptor,
  LearningMemorySignalPresentationDescriptor
} from "./presentation";

export type Urgency = "low" | "medium" | "high";
export type RecommendationStatus = "pending" | "approved" | "dismissed" | "ordered";
export type SupplierOrderStatus = "draft" | "sent" | "completed";
export type InsightType = "sales" | "inventory" | "waste" | "cost" | "prep" | "ordering";
export type InsightSeverity = "info" | "warning" | "urgent";
export type InventoryStatus = "Good" | "Watch" | "Low" | "Critical";
export type DemandTrend = "normal" | "rising" | "falling" | "learning";
export type RestaurantRole = "owner" | "admin" | "manager" | "staff";
export type RestaurantMembershipStatus = "active" | "invited" | "disabled";
export type RestaurantServiceStyle = "quick_service" | "fast_casual" | "full_service" | "bar" | "cafe" | "ghost_kitchen";
export type PosIntegrationProvider = "square" | "toast" | "clover" | "lightspeed" | "manual_csv" | "demo";
export type IntegrationStatus = "not_connected" | "connected" | "paused" | "error";
export type PosPlanningSyncStatus = "fresh" | "stale" | "unknown";
export type SalesImportStatus = "queued" | "processing" | "completed" | "failed";
export type PurchaseOrderStatus = "draft" | "submitted" | "received" | "cancelled";
export type AiInsightRiskLevel = "low" | "medium" | "high";
export type AiInsightStatus = "generated" | "reviewed" | "dismissed" | "applied";
export type EmailProvider = "gmail";
export type EmailConnectionStatus = "not_connected" | "connected" | "needs_reauth" | "restricted";
export type SetupAttachmentKind = "csv" | "screenshot";
export type SetupAttachmentStatus = "queued" | "review_needed" | "processed" | "dismissed";

export interface RestaurantOperationalProfile {
  serviceStyle: RestaurantServiceStyle;
  orderCadence: string[];
  prepWindows: string[];
  primarySuppliers: string[];
  inventoryReviewDays: string[];
  notes: string | null;
}

export interface Restaurant {
  id: string;
  name: string;
  address: string | null;
  cuisine_type: string | null;
  brand_color: string;
  accent_color: string;
  logo_url: string | null;
  service_style: RestaurantServiceStyle;
  timezone: string;
  currency: string;
  operational_profile: RestaurantOperationalProfile;
  created_at: string;
}

export interface AppUser {
  id: string;
  restaurant_id: string | null;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface RestaurantMembership {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: RestaurantRole;
  status: RestaurantMembershipStatus;
  created_at: string;
  updated_at: string;
}

/**
 * Durable, tenant-scoped supplier identity. `display_name` is presentation
 * data and may change; `id` is the purchasing and delivery authority key.
 */
export interface Supplier {
  id: string;
  restaurant_id: string;
  display_name: string;
  normalized_name: string;
  /**
   * Weekdays the supplier delivers. 0=Sunday … 6=Saturday.
   * Empty means the delivery schedule is unknown.
   */
  delivery_days?: number[];
  /**
   * Local restaurant minutes from midnight for catching a same-day delivery.
   * Null/undefined means the cutoff is unknown.
   */
  order_cutoff_minutes?: number | null;
  created_at: string;
  updated_at: string;
}

/** A membership joined with the member's profile name and account email. */
export interface RestaurantTeamMember {
  restaurant_id: string;
  user_id: string;
  role: RestaurantRole;
  status: RestaurantMembershipStatus;
  name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export type PosSaleRecordKind = "sale" | "return";

export interface PosSale {
  id: string;
  restaurant_id: string;
  source_record_id?: string | null;
  provider_catalog_item_id?: string | null;
  provider_variation_id?: string | null;
  provider_location_id?: string | null;
  /** Positive quantity rows; `return` reverses depletion/demand. Defaults to sale. */
  record_kind?: PosSaleRecordKind;
  sale_date: string;
  /** Provider closed/sold instant when known. Null/absent means date-only evidence. */
  sold_at?: string | null;
  item_name: string;
  category: string;
  quantity_sold: number;
  gross_sales: number;
  net_sales: number;
  source_pos: string;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  restaurant_id: string;
  item_name: string;
  category: string;
  unit: string;
  current_quantity: number;
  par_level: number;
  reorder_threshold: number;
/** Whole days until delivery. 0 means unknown or same-day. */
  lead_time_days?: number;
  /** Minimum purchasable quantity in inventory units. 0 means no MOQ. */
  minimum_order_quantity?: number;
  /**
   * Expected usable shelf life in whole days after receipt.
   * 0 means unknown or not configured.
   */
  shelf_life_days?: number;
  /**
   * Minimum on-hand buffer in inventory units.
   * 0 means unused; when positive, the effective reorder trigger is
   * max(reorder_threshold, safety_stock).
   */
  safety_stock?: number;
  estimated_unit_cost: number;
  supplier_id: string;
  /** Display snapshot. Hosted reads overlay the supplier's current name. */
  supplier_name: string;
  last_updated: string;
  canonical_unit?: "g" | "ml" | "each" | null;
  canonical_quantity_per_unit?: number | null;
  canonical_unit_verification_status?: "draft" | "verified" | "rejected" | "expired";
  canonical_unit_verified_at?: string | null;
  canonical_unit_verified_by?: string | null;
}

/** Restaurant storage station (walk-in, line, dry). Main is reserved and auto-created. */
export interface StorageLocation {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** Per-station quantity breakdown. Restaurant total remains inventory_items.current_quantity. */
export interface InventoryLocationBalance {
  id: string;
  restaurant_id: string;
  inventory_item_id: string;
  storage_location_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export type InventoryCountSessionStatus = "in_progress" | "submitted" | "approved" | "cancelled";

export interface InventoryCountSession {
  id: string;
  restaurant_id: string;
  status: InventoryCountSessionStatus;
  started_by: string | null;
  submitted_by: string | null;
  approved_by: string | null;
  cancelled_by: string | null;
  started_at: string;
  submitted_at: string | null;
  approved_at: string | null;
  cancelled_at: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryCountLine {
  id: string;
  restaurant_id: string;
  session_id: string;
  inventory_item_id: string;
  item_name: string;
  unit: string;
  system_quantity_at_start: number;
  counted_quantity: number | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryCountSessionDetail {
  session: InventoryCountSession;
  lines: InventoryCountLine[];
}

export interface MenuItemIngredient {
  id: string;
  restaurant_id: string;
  menu_item_id?: string | null;
  menu_item_name: string;
  inventory_item_id: string;
  quantity_used_per_sale: number;
  unit: string;
}

export interface MenuItemIngredientInput {
  restaurant_id: string;
  menu_item_name: string;
  inventory_item_id: string;
  quantity_used_per_sale: number;
  unit: string;
}

export interface PurchaseRecommendation {
  id: string;
  restaurant_id: string;
  inventory_item_id: string;
  item_name: string;
  supplier_id: string;
  /** Display snapshot; never used to establish supplier authority. */
  supplier_name: string;
  recommended_quantity: number;
  unit: string;
  reason: string;
  urgency: Urgency;
  status: RecommendationStatus;
  supplier_order_id: string | null;
  created_at: string;
  generation_source?: "manual" | "mise_rules" | "legacy_client";
  planning_revision?: number | null;
  approval_authority?: Record<string, unknown> | null;
  approval_evaluated_at?: string | null;
  quantity_overridden?: boolean;
}

export interface SupplierOrder {
  id: string;
  restaurant_id: string;
  supplier_id: string;
  /** Historical display snapshot for the reviewed/sent order. */
  supplier_name: string;
  order_message: string;
  operator_note: string | null;
  status: SupplierOrderStatus;
  delivery_date: string | null;
  created_at: string;
}

export interface Insight {
  id: string;
  restaurant_id: string;
  insight_type: InsightType;
  title: string;
  description: string;
  why_it_matters?: string | null;
  recommended_action: string;
  severity: InsightSeverity;
  created_at: string;
  /** Additive locale-neutral metadata for Mise-generated rules. */
  presentation?: InsightPresentationDescriptor;
}

export interface PosIntegration {
  id: string;
  restaurant_id: string;
  provider: PosIntegrationProvider;
  status: IntegrationStatus;
  external_location_id: string | null;
  last_sync_at: string | null;
  authority_window_from?: string | null;
  authority_window_to?: string | null;
  authority_window_completed_at?: string | null;
  sync_cursor: string | null;
  /** fresh when signals match latest sales; stale when sales landed without a successful refresh. */
  planning_sync_status: PosPlanningSyncStatus;
  planning_synced_at: string | null;
  planning_sync_error_code: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SalesImport {
  id: string;
  restaurant_id: string;
  pos_integration_id: string | null;
  import_type: "pos_sync" | "csv_upload" | "manual_adjustment";
  status: SalesImportStatus;
  source_file_name: string | null;
  records_processed: number;
  error_message: string | null;
  metadata: Record<string, unknown>;
  imported_at: string;
}

export interface SupplierItem {
  id: string;
  restaurant_id: string;
  /** Nullable only for malformed legacy history that could not be backfilled. */
  supplier_id?: string | null;
  supplier_name: string;
  supplier_sku: string | null;
  item_name: string;
  unit: string;
  pack_size: string | null;
  estimated_unit_cost: number;
  preferred: boolean;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrder {
  id: string;
  restaurant_id: string;
  /** Nullable only for malformed legacy history that could not be backfilled. */
  supplier_id?: string | null;
  supplier_name: string;
  status: PurchaseOrderStatus;
  order_payload: Record<string, unknown>;
  subtotal_estimate: number;
  expected_delivery_date: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiInsight {
  id: string;
  restaurant_id: string;
  source: "openai_structured_output" | "rules_engine" | "operator_note";
  schema_version: string;
  output: Record<string, unknown>;
  risk_level: AiInsightRiskLevel;
  confidence: number;
  status: AiInsightStatus;
  generated_by: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  restaurant_id: string;
  actor_user_id: string | null;
  action: string;
  entity_table: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface RestaurantEmailConnection {
  id: string;
  restaurant_id: string;
  provider: EmailProvider;
  status: EmailConnectionStatus;
  sender_email: string | null;
  last_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupplierRecipient {
  id: string;
  restaurant_id: string;
  supplier_id: string;
  /** Current supplier display name returned for presentation. */
  supplier_name: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface SetupAttachment {
  id: string;
  restaurant_id: string;
  kind: SetupAttachmentKind;
  label: string;
  status: SetupAttachmentStatus;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const SUPPLIER_SEND_CONTENT_VERSION = "mise.supplier_send.v2" as const;

export type SupplierSendContentVersion = typeof SUPPLIER_SEND_CONTENT_VERSION;

export const SUPPLIER_SEND_CONTENT_BLOCKER_CODES = [
  "gmail_not_connected",
  "order_lines_missing",
  "order_not_draft",
  "send_content_invalid",
  "send_content_too_large",
  "send_subject_invalid",
  "supplier_email_invalid",
  "supplier_email_missing"
] as const;

export type SupplierSendContentBlockerCode =
  (typeof SUPPLIER_SEND_CONTENT_BLOCKER_CODES)[number];

export interface SupplierSendContentLine {
  recommendationId: string;
  inventoryItemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  supplierId: string;
  supplierName: string;
}

/**
 * Safe, server-authoritative supplier-send review material. The versioned
 * fingerprint binds the content-revision, identity, delivery, and line fields;
 * readiness and compatibility presentation fields are derived separately.
 */
export interface SupplierEmailPayload {
  contentVersion: SupplierSendContentVersion;
  contentFingerprint: string | null;
  contentRevision: number;
  restaurantId: string;
  orderId: string;
  supplierId: string;
  supplierName: string;
  to: string | null;
  from: string | null;
  subject: string | null;
  body: string;
  deliveryDate: string | null;
  operatorNote: string | null;
  lines: SupplierSendContentLine[];
  lineCount: number;
  ready: boolean;
  blockerCodes: SupplierSendContentBlockerCode[];
  /** @deprecated Prefer `ready`. */
  canSend: boolean;
  /** @deprecated Prefer bounded `blockerCodes`. */
  blockedReason: string | null;
}

export interface RestaurantOpsProfile {
  restaurant: Restaurant;
  posIntegrations: PosIntegration[];
  supplierItems: SupplierItem[];
  recentAiInsights: AiInsight[];
}

export interface SalesTrendPoint {
  label: string;
  sales: number;
}

export interface AttentionCard {
  id: string;
  title: string;
  detail: string;
  context?: string;
  actionLabel: string;
  route: "/inventory" | "/orders" | "/insights";
  severity: InsightSeverity;
}

export interface InventoryPrediction {
  averageDailyUsage: number;
  /**
   * Usual mapped daily demand from restaurant history or labeled demo fallback.
   * Distinct from blended `averageDailyUsage`, which may pull toward today.
   * Null when contaminated or Mise has no positive baseline to report.
   */
  baselineDailyUsage: number | null;
  historySampleDays: number;
  /**
   * Scannable restaurant service-day sample count behind demand memory.
   * Null when contaminated or when Mise has no restaurant_history samples, so
   * the detail fact never invents history depth from demo or current-day-only
   * demand.
   */
  historySampleDaysFact: number | null;
  historySource: "restaurant_history" | "demo_fallback" | "current_day" | "none";
  /**
   * Total recipe-mapped POS demand for the operating day, before the count-window
   * split. Distinct from `todayDepletion`, which is zero when a same-day verified
   * count already absorbed that demand into the counted baseline.
   */
  mappedTodayUsage: number;
  todayDepletion: number;
  projectedQuantity: number;
  projectedStatus: InventoryStatus;
  daysCoverage: number | null;
  /**
   * Expected ingredient usage over the next seven service days at the current
   * demand rate. Null when contaminated or Mise has no usable demand rate.
   */
  expectedNearTermUsage: number | null;
  coverageLabel: string;
  demandTrend: DemandTrend;
  trendLabel: string;
  suggestedOrderQuantity: number;
  /**
   * Scannable order quantity when Mise is recommending a buy (Critical/Low).
   * Null when contaminated or when no order is warranted, so the detail fact
   * never invents a purchase size beside coverage.
   */
  suggestedOrderQuantityFact: number | null;
  /**
   * Today's mapped POS demand divided by the historical baseline rate.
   * `1` matches usual demand; null when contaminated or no positive baseline
   * exists so Mise must not invent intensity from a single day alone.
   */
  demandIntensityRatio: number | null;
  /**
   * Deterministic 0–1 confidence for this projection from demand history and
   * verified-count freshness. Null when a contaminated projection must not
   * invent confidence. Capped below 1 so Mise never claims certainty.
   */
  forecastConfidence: number | null;
  /**
   * Chance projected coverage exceeds the eight-day safe holding window at the
   * current demand rate (0–1). Null when Mise must not invent a rate (no demand
   * rate or contaminated projection). Complements stockout risk for overstock /
   * waste pressure without requiring shelf-life metadata.
   */
  wasteRiskProbability: number | null;
  /**
   * Chance projected on-hand reaches zero within the next two service days at
   * the current demand rate (0–1). Null when Mise must not invent a rate
   * (no demand rate or contaminated projection).
   */
  stockoutProbability: number | null;
  /**
   * Operating-day calendar date when projected on-hand would reach zero at the
   * current demand rate. Null when Mise must not invent a date (no demand rate
   * or contaminated projection).
   */
  projectedStockoutDate: string | null;
  /** Fractional service days until projected on-hand reaches zero, or null with the date. */
  daysUntilStockout: number | null;
  /**
   * Operating calendar date when projected on-hand would hit the reorder
   * threshold at the current demand rate. Null when Mise cannot date an order
   * (no demand rate, no order quantity, or contaminated projection).
   */
  suggestedOrderByDate: string | null;
  /** Fractional service days until that reorder threshold, or null with the date. */
  daysUntilSuggestedOrder: number | null;
  suggestedAction: string;
  urgency: Urgency;
  basis: string;
  depletionCopy: string;
  confidenceCopy: string;
  recommendationCopy: string;
  whyItMatters: string;
  /**
   * Whether a verified physical count anchors this projection. Never derived from
   * `last_updated`. `contaminated_projection` means on-hand was last overwritten by an
   * invalid future-dated count, so the quantity itself must not drive decisions.
   */
  countEvidence: "verified_count" | "no_verified_count" | "contaminated_projection";
  /** Authoritative instant of the newest verified physical count for this item. */
  countedAt: string | null;
  countAgeHours: number | null;
  countFreshness: "fresh" | "stale" | "unverified";
  /** Mapped POS demand a same-operating-day count already absorbed, so it was not subtracted again. */
  unattributedTodayDepletion: number;
  /** False whenever Mise cannot fully anchor this projection to verified count time. */
  isTemporallyAuthoritative: boolean;
}

export interface InventoryOutlookItem {
  item: InventoryItem;
  prediction: InventoryPrediction;
}

export interface InventoryCategorySummary {
  proteins: number;
  produce: number;
  dryGoods: number;
  dairy: number;
  other: number;
}

export interface InventoryControlSummary {
  itemCount: number;
  wellStockedPercent: number;
  needOrderCount: number;
  criticalCount: number;
  lowCount: number;
  watchCount: number;
  stableCount: number;
  categoryCounts: InventoryCategorySummary;
  readinessLabel: string;
  operatorCopy: string;
  nextStep: string;
}

export interface RecipeBaselineItem {
  menuItemId?: string | null;
  menu_item_name: string;
  ingredientCount: number;
  linkedInventoryItems: string[];
  ingredients: RecipeBaselineIngredient[];
  todayQuantitySold: number;
  recipeRevision?: number;
  confirmedRevision?: number | null;
  confirmedAt?: string | null;
  authorityReady?: boolean;
}

export interface RecipeAuthorityState {
  menuItemId: string;
  menuItemName: string;
  active: boolean;
  recipeRevision: number;
  confirmedRevision: number | null;
  confirmedAt: string | null;
  ready: boolean;
}

export interface RecipeBaselineIngredient {
  mappingId: string;
  inventoryItemId: string;
  itemName: string;
  quantityUsedPerSale: number;
  unit: string;
}

export interface RecipeBaselineSummary {
  menuItemsTracked: number;
  ingredientMappings: number;
  inventoryItemsLinked: number;
  posItemsCovered: number;
  posItemsMissingRecipes: string[];
  coveragePercent: number;
  credibilityLabel: string;
  operatorCopy: string;
  items: RecipeBaselineItem[];
}

export interface MiseWorkflowSummary {
  posMenuItemsCovered: number;
  recipeLinks: number;
  projectedDepletedItems: number;
  pendingOrderItems: number;
}

export interface MiseCredibilitySummary {
  score: number;
  label: string;
  evidence: string[];
  nextStep: string;
}

export interface OrderQueueSummary {
  pendingItems: number;
  supplierCount: number;
  highUrgencyItems: number;
  draftCount: number;
  sentCount: number;
  readinessLabel: string;
  operatorCopy: string;
  nextStep: string;
}

export interface InsightSummary {
  signalCount: number;
  urgentCount: number;
  warningCount: number;
  learningCount: number;
  readinessLabel: string;
  operatorCopy: string;
  nextStep: string;
}

export type LearningMemoryTone = "brand" | "leaf" | "neutral" | "warning";

export interface LearningMemorySignal {
  label: string;
  value: string;
  detail: string;
  tone: LearningMemoryTone;
  /** Additive locale-neutral values; legacy/raw fields remain intact. */
  presentation?: LearningMemorySignalPresentationDescriptor;
}

export interface LearningMemorySummary {
  score: number;
  label: string;
  operatorCopy: string;
  nextStep: string;
  signals: LearningMemorySignal[];
  /** Additive locale-neutral branch codes; raw English remains available to legacy clients. */
  presentation?: LearningMemoryPresentationDescriptor;
}

export type DemoReadinessStatus = "ready" | "attention" | "missing";

export interface DemoReadinessCheck {
  id: string;
  label: string;
  detail: string;
  evidence: string;
  status: DemoReadinessStatus;
}

export interface DemoWalkthroughCheck {
  id: string;
  label: string;
  description: string;
  route: string | null;
  status: DemoReadinessStatus;
}

export interface DemoReadinessSummary {
  score: number;
  label: string;
  status: DemoReadinessStatus;
  completedCount: number;
  attentionCount: number;
  totalCount: number;
  checks: DemoReadinessCheck[];
  walkthroughChecks: DemoWalkthroughCheck[];
  nextStep: string;
}

export type SetupReadinessStepId = "profile" | "inventory" | "recipes" | "email";
export type SetupReadinessStatus = "complete" | "active" | "missing";

export interface SetupReadinessStep {
  id: SetupReadinessStepId;
  label: string;
  detail: string;
  status: SetupReadinessStatus;
  missing: string[];
}

export interface SetupReadinessSummary {
  percent: number;
  currentStep: SetupReadinessStepId;
  steps: SetupReadinessStep[];
  missingInventory: string[];
  missingRecipes: string[];
  missingSuppliers: string[];
  missingEmailSender: boolean;
  canShowSalesRhythm: boolean;
  canShowSupplierTrend: boolean;
  canShowRecipeCoverage: boolean;
  emailConnectionStatus: EmailConnectionStatus;
}

export interface SupplierOrderTrendPoint {
  label: string;
  orders: number;
}

export interface ConditionalAnalyticsSummary {
  canShowSalesRhythm: boolean;
  canShowSupplierTrend: boolean;
  canShowRecipeCoverage: boolean;
  supplierTrend: SupplierOrderTrendPoint[];
  supplierTrendLabel: string;
  emptyStates: {
    salesRhythm: string;
    supplierTrend: string;
    recipeCoverage: string;
  };
}

export interface TodaySummary {
  restaurantName: string;
  operatingSummary: string;
  miseStatus: string;
  learningNote: string;
  salesToday: number;
  netSalesToday: number;
  itemsSold: number;
  topItems: PosSale[];
  lowStockCount: number;
  inventoryAlerts: number;
  pendingRecommendations: number;
  importantInsight: Insight | null;
  attentionCards: AttentionCard[];
  salesTrend: SalesTrendPoint[];
  recipeBaseline: RecipeBaselineSummary;
  workflow: MiseWorkflowSummary;
  credibility: MiseCredibilitySummary;
}

export type InventoryItemPatch = Partial<
Pick<
    InventoryItem,
    | "current_quantity"
    | "par_level"
    | "reorder_threshold"
    | "lead_time_days"
    | "minimum_order_quantity"
    | "shelf_life_days"
    | "safety_stock"
  >
>;

/** Day-2 catalog create after setup. Supplier authority is the durable UUID. */
export type InventoryItemCreateInput = Pick<
  InventoryItem,
  | "item_name"
  | "category"
  | "unit"
  | "current_quantity"
  | "par_level"
  | "reorder_threshold"
  | "estimated_unit_cost"
  | "supplier_id"
>;

export type PosProvider = "Toast" | "Square" | "Clover" | "Lightspeed" | "Manual CSV Upload";
