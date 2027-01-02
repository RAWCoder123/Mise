import type {
  AppUser,
  AiInsight,
  AuditLog,
  Insight,
  InventoryItem,
  InventoryItemPatch,
  InventoryCountSessionDetail,
  MenuItemIngredient,
  MenuItemIngredientInput,
  PosIntegration,
  PosProvider,
  PosSale,
  PurchaseRecommendation,
  RecommendationStatus,
  Restaurant,
  RestaurantEmailConnection,
  RecipeAuthorityState,
  RestaurantMembership,
  RestaurantOpsProfile,
  RestaurantTeamMember,
  SetupAttachment,
  Supplier,
  SupplierEmailPayload,
  SupplierOrder,
  SupplierRecipient,
  SupplierSendContentVersion
} from "../../types/mise";
import { SUPPLIER_SEND_CONTENT_BLOCKER_CODES } from "../../types/mise";
import type { DemoSetupProfile } from "../demoData";
import type {
  InventoryEvent,
  InventoryEventAcceptance,
  InventoryEventInput,
  InventoryEventType
} from "../domain/inventoryLedger";
import type {
  ActivityEvent,
  ActivityFeedFilter
} from "../domain/activityEvents";
import type { MiseAction } from "../domain/miseActions";
import type {
  OperationalFindingDecision,
  OperationalFindingDecisionInput
} from "../domain/operationalFindingDecisions";
import type {
  PurchaseDecisionEvent,
  PurchaseDecisionPattern
} from "../domain/purchaseDecisionMemory";
import type {
  NormalizedPurchaseLineInput,
  PurchaseLine,
  PurchaseLineIngestionResult,
  PurchaseLineNetByItem,
  PurchaseLineSource
} from "../domain/purchaseLines";
import type { PurchaseLineItemLink } from "../domain/purchaseLineItemLinks";
import type { PurchaseLineCreditAttachment } from "../domain/purchaseLineCreditAttachments";
import type { PurchaseLineItemKeyAlias } from "../domain/purchaseLineItemKeyAliases";
import type { VerifiedProviderSaleMapping } from "../domain/providerSaleIdentity";
import {
  PURCHASE_AUTHORITY_BLOCKER_CODES,
  type PurchaseAuthorityResult
} from "../domain/purchaseAuthority";
import type {
  RestaurantMemory,
  RestaurantMemoryStatus
} from "../domain/restaurantMemory";
import type {
  AutonomyOperationalCategory,
  RestaurantAutonomyRule
} from "../domain/restaurantAutonomy";
import type {
  CompleteRestaurantTaskInput,
  CreateRestaurantTaskInput,
  RestaurantTask,
  RestaurantTaskRequiredRole
} from "../domain/restaurantTasks";
import type {
  RecalculationCycle,
  RecalculationRunStatus
} from "../domain/recalculationSchedule";
import type { SupplierDeliveryHistory } from "../domain/supplierReliability";
import type { RecommendationWorkflowResult, SupplierOrderSentWorkflowResult } from "../domain/miseDomain";

/**
 * One finished recalculation attempt, as recorded through
 * `public.record_recalculation_run`. The ledger is append-only: an identical
 * replay of `idempotencyKey` returns the original row and a different payload
 * on the same key is rejected.
 */
export interface RecalculationRunInput {
  restaurantId: string;
  cycle: RecalculationCycle;
  /** Restaurant-local service day (YYYY-MM-DD), rolled at the 04:00 boundary. */
  operatingDate: string;
  status: RecalculationRunStatus;
  /** 1-based, bounded by RECALCULATION_MAX_ATTEMPTS. */
  attempt: number;
  jobName: string;
  /** Role accountable for reviewing a dead letter, not for recording the run. */
  monitoringOwner: RestaurantTaskRequiredRole;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  timedOut: boolean;
  failureReason: string | null;
  /** Stable per-cycle identity, reused across retries. */
  cycleKey: string;
  /** Per-attempt replay unit: `{cycleKey}:attempt-{n}`. */
  idempotencyKey: string;
}

export interface PersistedRecalculationRun extends RecalculationRunInput {
  id: string;
  recordedBy: string | null;
  recordedAt: string;
  correlationId: string;
}

export interface SupplierDeliveryLineInput {
  inventoryItemId: string;
  orderedQuantity?: number | null;
  receivedQuantity: number;
  damagedQuantity?: number;
  missingQuantity?: number;
  canonicalUnit: "g" | "ml" | "each";
  substitutionInventoryItemId?: string | null;
  unitPrice?: number | null;
  discrepancyReason?: string | null;
  storageLocationId?: string | null;
}

export interface SupplierDeliveryRecordResult {
  outcome: "applied" | "already_applied";
  status: "received" | "partially_received" | "discrepancy" | "unverified";
  deliveryId: string;
  supplierOrderId: string;
  outcomeId: string | null;
}
import {
  normalizeInsight,
  normalizeInventoryItem,
  normalizeMenuItemIngredient,
  normalizePosSale,
  normalizePurchaseRecommendation,
  normalizeRestaurant,
  normalizeRestaurantTeamMember
} from "../miseValidation";

export type PurchaseRecommendationInput = Omit<PurchaseRecommendation, "id" | "created_at">;
export type AuditLogInput = Pick<AuditLog, "restaurant_id" | "action" | "entity_table"> &
  Partial<Pick<AuditLog, "entity_id" | "metadata">>;
export type InventoryItemInput = Omit<InventoryItem, "id" | "last_updated">;
export type PosSaleInput = Omit<PosSale, "id" | "created_at">;
export type SupplierRecipientInput = Pick<
  SupplierRecipient,
  "restaurant_id" | "supplier_id" | "email"
>;
export type SetupAttachmentInput = Omit<SetupAttachment, "id" | "created_at" | "updated_at" | "created_by">;

/**
 * Recommendation history is only consumed by learned-quantity and suppression
 * logic, which never looks further back than this window (see
 * buildLearnedOrderQuantities in services/domain/miseDomain.ts). Fetches are
 * bounded to it so recompute paths do not scale with a tenant's full history.
 */
export const RECOMMENDATION_HISTORY_DAYS = 180;
export const OPERATIONAL_DECISION_HISTORY_DAYS = 180;

export type GmailIntegrationErrorStatus =
  | "approval_required"
  | "delivery_requires_review"
  | "draft_authority_incomplete"
  | "gmail_not_connected"
  | "in_progress"
  | "live_sending_disabled"
  | "needs_reauth"
  | "provider_rejected"
  | "provider_not_enabled"
  | "provider_unavailable"
  | "purchase_authority_stale"
  | "request_blocked"
  | "send_content_changed"
  | "send_content_unapproved"
  | "send_in_progress"
  | "server_configuration_missing"
  | "supplier_email_invalid"
  | "supplier_email_missing"
  | "unknown";

export const SUPPLIER_SEND_BLOCKER_CODES = [
  ...SUPPLIER_SEND_CONTENT_BLOCKER_CODES,
  ...PURCHASE_AUTHORITY_BLOCKER_CODES,
  "approval_required",
  "in_progress",
  "live_sending_disabled",
  "needs_reauth",
  "provider_not_enabled",
  "provider_rejected",
  "provider_unavailable",
  "purchase_authority_stale",
  "request_blocked",
  "send_content_changed",
  "send_content_unapproved",
  "send_verification_race",
  "server_configuration_missing"
] as const;

export type SupplierSendBlockerCode = (typeof SUPPLIER_SEND_BLOCKER_CODES)[number];

export class GmailIntegrationError extends Error {
  readonly status: GmailIntegrationErrorStatus;
  readonly blockerCodes: SupplierSendBlockerCode[];

  constructor(
    status: GmailIntegrationErrorStatus,
    message: string,
    blockerCodes: SupplierSendBlockerCode[] = []
  ) {
    super(message);
    this.name = "GmailIntegrationError";
    this.status = status;
    this.blockerCodes = blockerCodes;
  }
}

export type GmailConnectionWorkflowResult =
  | {
      status: "authorization_required";
      authorizationUrl: string;
      expiresAt: string | null;
    }
  | {
      status: "connected";
      outcome: "demo_connected";
      connection: RestaurantEmailConnection;
    };

export interface GmailDisconnectWorkflowResult {
  status: "not_connected";
  outcome: "disconnected" | "already_disconnected";
}

export type SquareIntegrationErrorStatus =
  | "authorization_required"
  | "not_connected"
  | "needs_reauth"
  | "provider_not_enabled"
  | "server_configuration_missing"
  | "request_blocked"
  | "unknown";

export class SquareIntegrationError extends Error {
  readonly status: SquareIntegrationErrorStatus;

  constructor(status: SquareIntegrationErrorStatus, message: string) {
    super(message);
    this.name = "SquareIntegrationError";
    this.status = status;
  }
}

export type SquareConnectionWorkflowResult =
  | {
      status: "authorization_required";
      authorizationUrl: string;
      expiresAt: string | null;
    }
  | {
      status: "connected";
      outcome: "demo_connected";
      integration: PosIntegration;
    };

export interface SquareDisconnectWorkflowResult {
  status: "not_connected";
  outcome: "disconnected" | "already_disconnected";
}

export interface SquareSyncWorkflowResult {
  status: "completed";
  importId: string | null;
  recordsProcessed: number;
  catalogProcessed: number;
  nonItemizedRefundOrderCount: number;
  nonItemizedRefundAmountTotal: number;
  nonItemizedRefundSampleOrderIds: string[];
  planningSyncStatus: "fresh" | "stale";
  planningSyncErrorCode: string | null;
}

export interface PosMappingMenuItemChoice {
  id: string;
  restaurantId: string;
  name: string;
  category: string | null;
}

export interface PosMappingReviewItem {
  id: string;
  restaurantId: string;
  provider: "square";
  locationId: string;
  providerLocationId: string;
  locationName: string;
  externalCatalogItemId: string;
  externalVariationId: string;
  externalName: string;
  suggestedMenuItemId: string | null;
  suggestedMenuItemName: string | null;
  suggestedMenuItemCategory: string | null;
  verificationStatus: "draft";
  updatedAt: string;
}

export interface PosMappingReviewQueue {
  restaurantId: string;
  pendingCount: number;
  mappings: PosMappingReviewItem[];
  menuItems: PosMappingMenuItemChoice[];
}

export interface PosMappingReviewResult {
  outcome: "verified" | "already_verified" | "rejected" | "already_rejected";
  mappingId: string;
  restaurantId: string;
  menuItemId: string | null;
  verificationStatus: "verified" | "rejected";
  verifiedAt: string | null;
  verifiedBy: string | null;
}

export interface SupplierOrderEmailSendResult {
  status: "sent";
  outcome: "applied" | "already_applied" | "already_sent";
  providerMessageId: string | null;
  sentToPreviouslyClaimedRecipient: boolean;
  order: SupplierOrder;
  orderedRecommendations: PurchaseRecommendation[];
}

export type SupplierSendContentApprovalResult =
  | {
      outcome: "applied" | "already_applied";
      action: MiseAction;
      contentVersion: SupplierSendContentVersion;
      contentFingerprint: string;
      blockerCodes: [];
    }
  | {
      outcome:
        | "send_content_changed"
        | "send_content_unapproved"
        | "send_in_progress"
        | "delivery_requires_review";
      action: null;
      contentVersion: null;
      contentFingerprint: null;
      blockerCodes: SupplierSendBlockerCode[];
    };

export interface RestaurantSetupSnapshotInput {
  inventoryItems: Array<
    Omit<InventoryItemInput, "supplier_id" | "supplier_name"> & {
      /** Local setup reference resolved atomically by the server. */
      supplier_client_reference_id: string;
    }
  >;
  suppliers: Array<{
    restaurant_id: string;
    client_reference_id: string;
    display_name: string;
    email: string | null;
  }>;
  recipeMappings: Array<{
    menu_item_name: string;
    inventory_item_name: string;
    quantity_used_per_sale: number;
    unit: string;
  }>;
  posSales: PosSaleInput[];
  attachments: Array<{
    client_reference_id: string;
    kind: SetupAttachment["kind"];
    label: string;
    status: SetupAttachment["status"];
  }>;
  skippedRecipeIngredients: number;
}

export interface RestaurantSetupSnapshotSummary {
  inventoryItemsSaved: number;
  supplierRecipientsSaved: number;
  recipeMappingsSaved: number;
  posSalesRowsSaved: number;
  attachmentMetadataSaved: number;
  skippedRecipeIngredients: number;
}

export interface RecipeMappingSignalInput {
  restaurantId: string;
  mappingId: string | null;
  menuItemName: string;
  inventoryItemId: string;
  quantityUsedPerSale: number;
  unit: string;
  expectedQuantity: number | null;
  recommendations: PurchaseRecommendationInput[];
  insights: Insight[];
}

export interface RecipeMappingDeleteInput {
  restaurantId: string;
  mappingId: string;
  recommendations: PurchaseRecommendationInput[];
  insights: Insight[];
}

export interface RestaurantData {
  restaurant: Restaurant;
  sales: PosSale[];
  inventoryItems: InventoryItem[];
  purchaseRecommendations: PurchaseRecommendation[];
  insights: Insight[];
  menuItemIngredients: MenuItemIngredient[];
  providerMappings: VerifiedProviderSaleMapping[];
}

export const RESTAURANT_EXPORT_DATASETS = [
  "pos_sales",
  "suppliers",
  "inventory_items",
  "inventory_events",
  "menu_item_ingredients",
  "purchase_recommendations",
  "purchase_decision_events",
  "purchase_lines",
  "purchase_line_item_links",
  "purchase_line_credit_attachments",
  "purchase_line_item_key_aliases",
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
  "restaurant_operational_controls",
  "pos_locations",
  "pos_catalog_item_mappings",
  "menu_items",
  "recipe_versions",
  "recipe_ingredients",
  "modifier_recipe_adjustments",
  "ingredient_substitutions",
  "operational_finding_decisions",
  "operational_issues",
  "activity_events",
  "mise_actions",
  "action_outcomes",
  "restaurant_memories",
  "restaurant_autonomy_rules",
  "supplier_order_confirmations",
  "supplier_deliveries",
  "supplier_delivery_items",
  "restaurant_tasks",
  "restaurant_task_dependencies",
  "recalculation_runs",
  "audit_logs"
] as const;

export type RestaurantExportDatasetName = (typeof RESTAURANT_EXPORT_DATASETS)[number];
export type RestaurantExportRow = Record<string, unknown> & { restaurant_id: string };

export interface RestaurantDataExport {
  schemaVersion: 1;
  generatedAt: string;
  restaurantId: string;
  restaurant: Restaurant;
  team: RestaurantTeamMember[];
  datasets: Record<RestaurantExportDatasetName, RestaurantExportRow[]>;
  counts: Record<RestaurantExportDatasetName | "team", number>;
  retention: {
    scope: "restaurant_operational_data";
    credentialsExcluded: true;
    privateSecurityLogsExcluded: true;
    backupDeletion: string;
  };
}

const restaurantExportProtectedKeyPattern =
  /(?:^|_)(?:access_token|refresh_token|oauth_token|client_secret|api_key|password|authorization|pkce_verifier|claim_token|credential_id|secret_id)(?:$|_)/i;

function assertRestaurantExportProtectedDataAbsent(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(assertRestaurantExportProtectedDataAbsent);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (restaurantExportProtectedKeyPattern.test(key)) {
      throw new Error("Restaurant export contained protected provider data.");
    }
    assertRestaurantExportProtectedDataAbsent(nested);
  }
}

export interface PlanningSupplierSchedule {
  supplierId: string;
  deliveryDays: number[];
  orderCutoffMinutes: number | null;
}

export interface PlanningData {
  inventoryItems: InventoryItem[];
  sales: PosSale[];
  menuItemIngredients: MenuItemIngredient[];
  providerMappings: VerifiedProviderSaleMapping[];
  operatingDate: string;
  /** Restaurant timezone, needed to place a verified count inside the right operating day. */
  timeZone: string;
  /** Supplier delivery windows used for coverage-versus-next-delivery risk. */
  supplierSchedules: PlanningSupplierSchedule[];
}

export interface MiseRepository {
  fetchMembershipsForAuthUser(userId: string): Promise<RestaurantMembership[]>;
  /** Membership rows joined with member names and emails for the team screen. */
  fetchRestaurantTeam(restaurantId: string): Promise<RestaurantTeamMember[]>;
  /**
   * Adds an existing Mise account to the restaurant by email. Throws
   * TeamMembershipError("account_not_found") when no account uses the email —
   * there is no pending-invite system.
   */
  addRestaurantMemberByEmail(
    restaurantId: string,
    email: string,
    role: Exclude<RestaurantMembership["role"], "owner">
  ): Promise<RestaurantTeamMember>;
  addRestaurantMember(restaurantId: string, targetUserId: string, role: RestaurantMembership["role"]): Promise<RestaurantMembership>;
  updateRestaurantMember(
    restaurantId: string,
    targetUserId: string,
    patch: Partial<Pick<RestaurantMembership, "role" | "status">>
  ): Promise<RestaurantMembership>;
  removeRestaurantMember(restaurantId: string, targetUserId: string): Promise<RestaurantMembership>;
  updateMyProfile(name: string): Promise<AppUser>;
  /**
   * Permanently deletes the signed-in operator's account. Hosted mode invokes
   * the delete-account Edge Function. When `restaurantId` is provided, the
   * restaurant-scoped firewall / audit reservation runs (sole-owner restaurants
   * cascade away and the auth user is removed). When omitted/null, the caller
   * must have zero active memberships and only the Auth account is removed.
   * Demo mode resets the on-device demo store.
   */
  deleteAccount(restaurantId?: string | null): Promise<void>;
  exportRestaurantData(restaurantId: string): Promise<RestaurantDataExport>;
  createRestaurantWithOwner(name: string, cuisineType?: string | null): Promise<Restaurant>;
  fetchRestaurant(restaurantId: string): Promise<Restaurant>;
  updateRestaurantProfile(
    restaurantId: string,
    patch: Partial<
      Pick<
        Restaurant,
        | "name"
        | "address"
        | "cuisine_type"
        | "brand_color"
        | "accent_color"
        | "logo_url"
        | "service_style"
        | "timezone"
        | "currency"
        | "operational_profile"
      >
    >
  ): Promise<Restaurant>;
  fetchRestaurantOpsProfile(restaurantId: string): Promise<RestaurantOpsProfile>;
  fetchPosIntegrations(restaurantId: string): Promise<PosIntegration[]>;
  fetchAiInsights(restaurantId: string): Promise<AiInsight[]>;
  createAiInsight(input: Omit<AiInsight, "id" | "created_at">): Promise<AiInsight>;
  recordAuditLog(input: AuditLogInput): Promise<void>;
  fetchRestaurantData(restaurantId: string): Promise<RestaurantData>;
  recordOperationalFindingDecision(
    input: OperationalFindingDecisionInput
  ): Promise<OperationalFindingDecision>;
  fetchOperationalFindingDecisions(
    restaurantId: string
  ): Promise<OperationalFindingDecision[]>;
  fetchInventoryItems(restaurantId: string): Promise<InventoryItem[]>;
  fetchSuppliers(restaurantId: string): Promise<Supplier[]>;
  createSupplier(restaurantId: string, displayName: string): Promise<Supplier>;
  renameSupplier(restaurantId: string, supplierId: string, displayName: string): Promise<Supplier>;
  updateSupplierDeliverySchedule(
    restaurantId: string,
    supplierId: string,
    deliveryDays: number[],
    orderCutoffMinutes: number | null
  ): Promise<Supplier>;
  reassignInventoryItemSupplier(
    restaurantId: string,
    itemId: string,
    supplierId: string
  ): Promise<InventoryItem>;
  fetchVerifiedProviderMappings(restaurantId: string): Promise<VerifiedProviderSaleMapping[]>;
  listInventoryEvents(
    restaurantId: string,
    options?: {
      eventTypes?: InventoryEventType[];
      limit?: number;
      since?: string;
      /** Only rows with a ledger sequence strictly greater than this value. */
      sinceSequence?: number;
    }
  ): Promise<InventoryEvent[]>;
  /**
   * Records an append-only, server-authoritative inventory event. Hosted mode
   * must use record_inventory_event; clients never insert into the ledger.
   */
  recordInventoryEvent(input: InventoryEventInput): Promise<InventoryEventAcceptance>;
  fetchStorageLocations(restaurantId: string): Promise<import("../../types/mise").StorageLocation[]>;
  createStorageLocation(
    restaurantId: string,
    name: string
  ): Promise<import("../../types/mise").StorageLocation>;
  fetchInventoryLocationBalances(
    restaurantId: string,
    itemId: string
  ): Promise<import("../../types/mise").InventoryLocationBalance[]>;
  transferInventory(
    restaurantId: string,
    itemId: string,
    fromStorageLocationId: string,
    toStorageLocationId: string,
    quantity: number,
    note: string | null
  ): Promise<import("../../types/mise").InventoryItem>;
  verifyInventoryItemCanonicalUnit(
    restaurantId: string,
    itemId: string,
    canonicalUnit: "g" | "ml" | "each",
    canonicalQuantityPerUnit: number
  ): Promise<InventoryItem>;
  fetchPlanningData(restaurantId: string): Promise<PlanningData>;
  saveRestaurantSetupSnapshot(
    restaurantId: string,
    input: RestaurantSetupSnapshotInput
  ): Promise<RestaurantSetupSnapshotSummary>;
  upsertInventoryItem(input: InventoryItemInput): Promise<InventoryItem>;
  createInventoryItemAndSignals(
    restaurantId: string,
    input: Pick<
      InventoryItem,
      | "item_name"
      | "category"
      | "unit"
      | "current_quantity"
      | "par_level"
      | "reorder_threshold"
      | "estimated_unit_cost"
      | "supplier_id"
    >,
    recommendations: PurchaseRecommendationInput[],
    insights: Insight[]
  ): Promise<InventoryItem>;
  createPosSale(input: PosSaleInput): Promise<PosSale>;
  updateInventoryItem(restaurantId: string, itemId: string, patch: InventoryItemPatch): Promise<InventoryItem>;
  updateInventoryItemAndSignals(
    restaurantId: string,
    itemId: string,
    expectedLastUpdated: string,
    patch: InventoryItemPatch,
    recommendations: PurchaseRecommendationInput[],
    insights: Insight[]
  ): Promise<InventoryItem>;
  fetchOpenInventoryCountSession(restaurantId: string): Promise<InventoryCountSessionDetail | null>;
  fetchInventoryCountSession(restaurantId: string, sessionId: string): Promise<InventoryCountSessionDetail>;
  beginInventoryCountSession(restaurantId: string, note: string | null): Promise<InventoryCountSessionDetail>;
  saveInventoryCountLines(
    restaurantId: string,
    sessionId: string,
    lines: Array<{ inventoryItemId: string; countedQuantity: number; note?: string | null }>
  ): Promise<InventoryCountSessionDetail>;
  submitInventoryCountSession(restaurantId: string, sessionId: string): Promise<InventoryCountSessionDetail>;
  cancelInventoryCountSession(restaurantId: string, sessionId: string): Promise<InventoryCountSessionDetail>;
  approveInventoryCountSession(
    restaurantId: string,
    sessionId: string,
    recommendations: PurchaseRecommendationInput[],
    insights: Insight[]
  ): Promise<InventoryCountSessionDetail>;
  updateMenuItemIngredientQuantity(
    restaurantId: string,
    mappingId: string,
    quantityUsedPerSale: number
  ): Promise<MenuItemIngredient>;
  upsertMenuItemIngredient(input: MenuItemIngredientInput): Promise<MenuItemIngredient>;
  saveRecipeMappingAndSignals(input: RecipeMappingSignalInput): Promise<MenuItemIngredient>;
  deleteRecipeMappingAndSignals(input: RecipeMappingDeleteInput): Promise<void>;
  fetchRecipeAuthorities(restaurantId: string): Promise<RecipeAuthorityState[]>;
  confirmRecipeComplete(
    restaurantId: string,
    menuItemId: string,
    expectedRevision: number
  ): Promise<RecipeAuthorityState>;
  findPendingRecommendation(restaurantId: string, itemId: string): Promise<PurchaseRecommendation | null>;
  createPurchaseRecommendation(input: PurchaseRecommendationInput): Promise<PurchaseRecommendation>;
  fetchPurchaseRecommendations(
    restaurantId: string,
    status?: RecommendationStatus | "all"
  ): Promise<PurchaseRecommendation[]>;
  fetchPurchaseRecommendationAuthorities(
    restaurantId: string
  ): Promise<Record<string, PurchaseAuthorityResult>>;
  /**
   * Recommendations from the last RECOMMENDATION_HISTORY_DAYS, newest first.
   * Use this (not fetchPurchaseRecommendations(..., "all")) when recomputing
   * learned quantities or suppression so reads stay bounded per tenant.
   */
  fetchRecommendationHistory(restaurantId: string): Promise<PurchaseRecommendation[]>;
  updatePurchaseRecommendation(
    restaurantId: string,
    recommendationId: string,
    patch: Partial<Pick<PurchaseRecommendation, "status" | "recommended_quantity" | "supplier_order_id">>
  ): Promise<PurchaseRecommendation>;
  approvePurchaseRecommendation(
    restaurantId: string,
    recommendationId: string,
    recommendedQuantity?: number
  ): Promise<RecommendationWorkflowResult>;
  dismissPurchaseRecommendation(
    restaurantId: string,
    recommendationId: string
  ): Promise<RecommendationWorkflowResult>;
  undoPurchaseRecommendationAction(
    restaurantId: string,
    recommendationId: string
  ): Promise<RecommendationWorkflowResult>;
  fetchPurchaseDecisionPatterns(restaurantId: string): Promise<PurchaseDecisionPattern[]>;
  excludePurchaseDecisionEvent(
    restaurantId: string,
    eventId: string
  ): Promise<PurchaseDecisionEvent>;
  /**
   * MISE-004C purchase history. Ingestion is idempotent on
   * (restaurant, supplier, document reference, line index); reads are
   * tenant-scoped; nothing here mutates or removes a recorded line.
   */
  ingestPurchaseLines(input: {
    restaurantId: string;
    source: PurchaseLineSource;
    sourceDocumentReference: string;
    lines: NormalizedPurchaseLineInput[];
    supplierId?: string | null;
    correlationId?: string | null;
  }): Promise<PurchaseLineIngestionResult>;
  fetchPurchaseLines(restaurantId: string, limit?: number): Promise<PurchaseLine[]>;
  supersedePurchaseLine(
    restaurantId: string,
    lineId: string,
    correction: NormalizedPurchaseLineInput
  ): Promise<PurchaseLine>;
  /** Factual nets from recorded lines. Unmatched credits are flagged, not folded in. */
  fetchPurchaseLineNetByItem(restaurantId: string): Promise<PurchaseLineNetByItem[]>;
  /** Manager-verified purchase-line → inventory-item bindings. */
  fetchPurchaseLineItemLinks(restaurantId: string): Promise<PurchaseLineItemLink[]>;
  linkPurchaseLineItem(input: {
    restaurantId: string;
    normalizedItemKey: string;
    inventoryItemId: string;
    supplierId?: string | null;
  }): Promise<PurchaseLineItemLink>;
  revokePurchaseLineItemLink(
    restaurantId: string,
    linkId: string
  ): Promise<PurchaseLineItemLink>;
  applyPurchaseLineLinkedUnitCost(
    restaurantId: string,
    linkId: string
  ): Promise<InventoryItem>;
  /** Manager-verified post-hoc credit → purchase attachments. */
  fetchPurchaseLineCreditAttachments(
    restaurantId: string
  ): Promise<PurchaseLineCreditAttachment[]>;
  attachPurchaseLineCredit(input: {
    restaurantId: string;
    creditLineId: string;
    purchaseLineId: string;
  }): Promise<PurchaseLineCreditAttachment>;
  revokePurchaseLineCreditAttachment(
    restaurantId: string,
    attachmentId: string
  ): Promise<PurchaseLineCreditAttachment>;
  fetchPurchaseLineItemKeyAliases(restaurantId: string): Promise<PurchaseLineItemKeyAlias[]>;
  aliasPurchaseLineItemKey(input: {
    restaurantId: string;
    aliasItemKey: string;
    canonicalItemKey: string;
    supplierId?: string | null;
  }): Promise<PurchaseLineItemKeyAlias>;
  revokePurchaseLineItemKeyAlias(
    restaurantId: string,
    aliasId: string
  ): Promise<PurchaseLineItemKeyAlias>;
  replacePendingRecommendations(restaurantId: string, inserts: PurchaseRecommendationInput[]): Promise<void>;
  fetchSupplierOrders(restaurantId: string): Promise<SupplierOrder[]>;
  /**
   * Bounded, newest-first receipt evidence used for supplier reliability.
   * Every returned delivery and line must belong to the requested restaurant.
   */
  fetchSupplierDeliveryHistory(restaurantId: string): Promise<SupplierDeliveryHistory>;
  fetchSupplierOrder(restaurantId: string, orderId: string): Promise<SupplierOrder>;
  fetchSupplierOrderConfirmations(
    restaurantId: string,
    options?: { supplierOrderId?: string }
  ): Promise<
    import("../domain/supplierConfirmationDeliveryApply").SupplierOrderConfirmationRecord[]
  >;
  applySupplierConfirmationDeliveryDate(
    restaurantId: string,
    input: { supplierOrderId: string; confirmationId: string }
  ): Promise<
    import("../domain/supplierConfirmationDeliveryApply").ConfirmationDeliveryApplyResult
  >;
  updateSupplierOrder(
    restaurantId: string,
    orderId: string,
    patch: Partial<Pick<SupplierOrder, "operator_note" | "delivery_date">>
  ): Promise<SupplierOrder>;
  markSupplierOrderSent(restaurantId: string, orderId: string): Promise<SupplierOrderSentWorkflowResult>;
  connectRestaurantGmail(restaurantId: string): Promise<GmailConnectionWorkflowResult>;
  disconnectRestaurantGmail(restaurantId: string): Promise<GmailDisconnectWorkflowResult>;
  connectRestaurantSquare(restaurantId: string): Promise<SquareConnectionWorkflowResult>;
  disconnectRestaurantSquare(restaurantId: string): Promise<SquareDisconnectWorkflowResult>;
  syncSquarePosSales(
    restaurantId: string,
    from: string,
    to: string
  ): Promise<SquareSyncWorkflowResult>;
  fetchSquarePosIntegration(restaurantId: string): Promise<PosIntegration | null>;
  fetchPosMappingReviewQueue(restaurantId: string): Promise<PosMappingReviewQueue>;
  reviewPosCatalogMapping(
    restaurantId: string,
    mappingId: string,
    menuItemId: string | null,
    decision: "verify" | "reject"
  ): Promise<PosMappingReviewResult>;
  previewSupplierSendContent(restaurantId: string, orderId: string): Promise<SupplierEmailPayload>;
  sendSupplierOrderEmail(restaurantId: string, orderId: string): Promise<SupplierOrderEmailSendResult>;
  fetchInsights(restaurantId: string): Promise<Insight[]>;
  replaceInsights(restaurantId: string, insights: Insight[]): Promise<void>;
  replaceOperationalSignals(
    restaurantId: string,
    recommendations: PurchaseRecommendationInput[],
    insights: Insight[]
  ): Promise<void>;
  fetchEmailConnectionState(restaurantId: string): Promise<RestaurantEmailConnection | null>;
  fetchSupplierRecipients(restaurantId: string): Promise<SupplierRecipient[]>;
  upsertSupplierRecipient(input: SupplierRecipientInput): Promise<SupplierRecipient>;
  createSetupAttachment(input: SetupAttachmentInput): Promise<SetupAttachment>;
  loadDemoPOSData(provider: PosProvider, setupProfile?: DemoSetupProfile): Promise<Restaurant>;
  resetDemoData(provider: PosProvider | null, setupProfile?: DemoSetupProfile): Promise<Restaurant>;
  fetchPOSStatus(restaurantId?: string | null): Promise<{ provider: PosProvider | null; connectedAt: string | null; label: string }>;
  listActivityEvents(
    restaurantId: string,
    options?: {
      since?: string;
      until?: string;
      limit?: number;
      filter?: ActivityFeedFilter;
      attentionOnly?: boolean;
    }
  ): Promise<ActivityEvent[]>;
  listRestaurantTasks(restaurantId: string): Promise<RestaurantTask[]>;
  createRestaurantTask(input: CreateRestaurantTaskInput): Promise<RestaurantTask>;
  completeRestaurantTask(input: CompleteRestaurantTaskInput): Promise<RestaurantTask>;
  reopenRestaurantTask(restaurantId: string, taskId: string): Promise<RestaurantTask>;
  /**
   * Recalculation run ledger. Reads stay bounded to recent service days so a
   * long-lived restaurant never pulls its whole job history to decide what is
   * due right now.
   */
  listRecalculationRuns(
    restaurantId: string,
    options?: { sinceOperatingDate?: string; limit?: number }
  ): Promise<PersistedRecalculationRun[]>;
  recordRecalculationRun(input: RecalculationRunInput): Promise<PersistedRecalculationRun>;
  listMiseActions(
    restaurantId: string,
    options?: { status?: MiseAction["status"] | "awaiting_decision"; limit?: number }
  ): Promise<MiseAction[]>;
  fetchSupplierSendAction?(restaurantId: string, orderId: string): Promise<MiseAction | null>;
  decideMiseAction(
    restaurantId: string,
    actionId: string,
    decision: "approved" | "rejected"
  ): Promise<MiseAction>;
  approveSupplierSendContent(
    restaurantId: string,
    actionId: string,
    orderId: string,
    contentFingerprint: string
  ): Promise<SupplierSendContentApprovalResult>;
  listRestaurantMemories(
    restaurantId: string,
    options?: { status?: RestaurantMemoryStatus | "actionable"; limit?: number }
  ): Promise<RestaurantMemory[]>;
  updateRestaurantMemoryDecision(
    restaurantId: string,
    memoryId: string,
    decision: Exclude<RestaurantMemoryStatus, "active">,
    correction?: string | null
  ): Promise<RestaurantMemory>;
  listAutonomyRules(restaurantId: string): Promise<RestaurantAutonomyRule[]>;
  upsertAutonomyRule(
    restaurantId: string,
    input: {
      actionType: string;
      operationalCategory: AutonomyOperationalCategory;
      maximumAutonomyLevel: 1 | 2 | 3 | 4 | 5;
      requiresApproval: boolean;
      enabled: boolean;
      spendLimitCents?: number | null;
      supplierId?: string | null;
      communicationType?: string | null;
      allowedStartTime?: string | null;
      allowedEndTime?: string | null;
    }
  ): Promise<RestaurantAutonomyRule>;
  recordSupplierOrderDelivery(
    restaurantId: string,
    input: {
      supplierOrderId: string;
      clientDeliveryId: string;
      receivedAt: string;
      lines: SupplierDeliveryLineInput[];
      invoiceTotal?: number | null;
      notes?: string | null;
    }
  ): Promise<SupplierDeliveryRecordResult>;
}

export function recommendationHistoryCutoffIso(now = Date.now()): string {
  return new Date(now - RECOMMENDATION_HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

export function operationalDecisionHistoryCutoffIso(now = Date.now()): string {
  return new Date(now - OPERATIONAL_DECISION_HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

export function normalizeRestaurantData(
  restaurant: Restaurant,
  sales: PosSale[],
  inventoryItems: InventoryItem[],
  purchaseRecommendations: PurchaseRecommendation[],
  insights: Insight[],
  menuItemIngredients: MenuItemIngredient[],
  providerMappings: VerifiedProviderSaleMapping[] = []
): RestaurantData {
  return {
    restaurant: normalizeRestaurant(restaurant),
    sales: sales.map(normalizePosSale),
    inventoryItems: inventoryItems.map(normalizeInventoryItem),
    purchaseRecommendations: purchaseRecommendations.map(normalizePurchaseRecommendation),
    insights: insights.map(normalizeInsight),
    menuItemIngredients: menuItemIngredients.map(normalizeMenuItemIngredient),
    providerMappings: [...providerMappings]
  };
}

export function normalizeRestaurantDataExport(
  value: unknown,
  expectedRestaurantId: string
): RestaurantDataExport {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Restaurant export returned an invalid response.");
  }
  const payload = value as Record<string, unknown>;
  const serializedBytes = new TextEncoder().encode(JSON.stringify(payload)).byteLength;
  if (serializedBytes > 6 * 1024 * 1024) {
    throw new Error("Restaurant export exceeded the supported in-app size.");
  }
  if (
    payload.schemaVersion !== 1 ||
    payload.restaurantId !== expectedRestaurantId ||
    typeof payload.generatedAt !== "string" ||
    !Number.isFinite(Date.parse(payload.generatedAt))
  ) {
    throw new Error("Restaurant export returned an invalid response.");
  }
  assertRestaurantExportProtectedDataAbsent(payload);

  const restaurant = normalizeRestaurant(payload.restaurant as Restaurant);
  if (restaurant.id !== expectedRestaurantId) {
    throw new Error("Restaurant export failed restaurant scope validation.");
  }
  if (!Array.isArray(payload.team)) {
    throw new Error("Restaurant export returned an invalid team directory.");
  }
  const team = payload.team.map(normalizeRestaurantTeamMember);
  if (team.some((member) => member.restaurant_id !== expectedRestaurantId)) {
    throw new Error("Restaurant export failed restaurant scope validation.");
  }

  if (!payload.datasets || typeof payload.datasets !== "object" || Array.isArray(payload.datasets)) {
    throw new Error("Restaurant export returned invalid datasets.");
  }
  if (!payload.counts || typeof payload.counts !== "object" || Array.isArray(payload.counts)) {
    throw new Error("Restaurant export returned invalid counts.");
  }
  const sourceDatasets = payload.datasets as Record<string, unknown>;
  const sourceCounts = payload.counts as Record<string, unknown>;
  const datasets = {} as Record<RestaurantExportDatasetName, RestaurantExportRow[]>;
  const counts = {} as Record<RestaurantExportDatasetName | "team", number>;
  counts.team = team.length;
  if (sourceCounts.team !== team.length) {
    throw new Error("Restaurant export returned an incomplete team directory.");
  }

  for (const name of RESTAURANT_EXPORT_DATASETS) {
    const rows = sourceDatasets[name];
    if (!Array.isArray(rows) || rows.length > 5_000 || sourceCounts[name] !== rows.length) {
      throw new Error(`Restaurant export returned an incomplete ${name} dataset.`);
    }
    const normalizedRows = rows.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        throw new Error(`Restaurant export returned an invalid ${name} row.`);
      }
      const record = row as RestaurantExportRow;
      if (record.restaurant_id !== expectedRestaurantId) {
        throw new Error("Restaurant export failed restaurant scope validation.");
      }
      return record;
    });
    datasets[name] = normalizedRows;
    counts[name] = normalizedRows.length;
  }

  const retention = payload.retention as Partial<RestaurantDataExport["retention"]> | null;
  if (
    !retention ||
    retention.scope !== "restaurant_operational_data" ||
    retention.credentialsExcluded !== true ||
    retention.privateSecurityLogsExcluded !== true ||
    typeof retention.backupDeletion !== "string"
  ) {
    throw new Error("Restaurant export returned an invalid retention statement.");
  }

  return {
    schemaVersion: 1,
    generatedAt: payload.generatedAt,
    restaurantId: expectedRestaurantId,
    restaurant,
    team,
    datasets,
    counts,
    retention: {
      scope: "restaurant_operational_data",
      credentialsExcluded: true,
      privateSecurityLogsExcluded: true,
      backupDeletion: retention.backupDeletion.slice(0, 500)
    }
  };
}
