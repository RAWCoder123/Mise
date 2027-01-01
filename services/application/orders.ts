import type { RecommendationStatus, SupplierOrder } from "../../types/mise";
import { buildOrderQueueSummary } from "../domain/miseDomain";
import {
  assessOrderAutomation,
  type OrderAutomationAssessment,
  type OrderAutomationPolicy
} from "../domain/orderAutomation";
import { buildSupplierRecipientDirectory } from "../domain/supplierRecipients";
import {
  resolveSupplierSpendTrend,
  type SupplierSpendTrend,
  type SupplierSpendTrendPoint
} from "../domain/supplierSpend";
import {
  PurchaseAuthorityBlockedError,
  type PurchaseAuthorityResult
} from "../domain/purchaseAuthority";
import {
  assertPilotCanRecommend,
  isPilotReadinessBlockedError,
  PilotReadinessUnavailableError
} from "../domain/pilotReadiness";
import { resolveAdvisoryPurchaseDecisionPatterns } from "../domain/purchaseDecisionMemory";
import {
  buildSupplierReliabilitySummary,
  buildSupplierOrderDeliveryEvidence,
  indexLatestSupplierOrderDeliveryEvidence,
  type SupplierOrderDeliveryEvidence,
  type SupplierReliabilitySummary
} from "../domain/supplierReliability";
import {
  selectConfirmationDeliveryApplyCandidate,
  type ConfirmationDeliveryApplyResult,
  type SupplierConfirmationDeliveryApplyCandidate,
  type SupplierOrderConfirmationRecord
} from "../domain/supplierConfirmationDeliveryApply";
import {
  requireRecommendationApprovalQuantity,
  requireSupplierOperatorNote,
  requireSupplierRecipientInput
} from "../miseValidation";
import { fetchPilotReadiness } from "./pilotReadiness";
import { getMiseRepository } from "./repository";
import { GmailIntegrationError } from "../repositories/miseRepository";
import type {
  GmailConnectionWorkflowResult,
  GmailDisconnectWorkflowResult,
  GmailIntegrationErrorStatus,
  SupplierOrderEmailSendResult
} from "../repositories/miseRepository";

export { GmailIntegrationError };
export type {
  GmailConnectionWorkflowResult,
  GmailDisconnectWorkflowResult,
  GmailIntegrationErrorStatus,
  SupplierOrderEmailSendResult
};

const repository = getMiseRepository();

export async function fetchPurchaseRecommendations(
  restaurantId: string,
  status: RecommendationStatus | "all" = "pending"
) {
  return repository.fetchPurchaseRecommendations(restaurantId, status);
}

export async function fetchPurchaseRecommendationAuthorities(
  restaurantId: string
): Promise<Record<string, PurchaseAuthorityResult>> {
  const normalizedRestaurantId = restaurantId.trim();
  if (!normalizedRestaurantId) throw new Error("Missing restaurant workspace.");
  return repository.fetchPurchaseRecommendationAuthorities(normalizedRestaurantId);
}

export async function approvePurchaseRecommendation(
  restaurantId: string,
  recommendationId: string,
  recommendedQuantity?: number
) {
  const normalizedRestaurantId = restaurantId.trim();
  if (!normalizedRestaurantId) throw new Error("Missing restaurant workspace.");

  // Fail closed before the approval RPC: UI gates are not authorization.
  let readiness;
  try {
    readiness = await fetchPilotReadiness(normalizedRestaurantId);
  } catch (error) {
    if (isPilotReadinessBlockedError(error) || error instanceof PilotReadinessUnavailableError) {
      throw error;
    }
    throw new PilotReadinessUnavailableError(
      error instanceof Error && error.message.trim()
        ? error.message
        : "Pilot readiness could not be verified for this restaurant."
    );
  }
  assertPilotCanRecommend(readiness);

  const result = await repository.approvePurchaseRecommendation(
    normalizedRestaurantId,
    recommendationId,
    recommendedQuantity === undefined
      ? undefined
      : requireRecommendationApprovalQuantity(recommendedQuantity)
  );
  if (result.outcome === "blocked" || result.authority?.ready === false) {
    throw new PurchaseAuthorityBlockedError(result.authority ?? {
      ready: false,
      blockers: [],
      evaluatedAt: new Date().toISOString(),
      planningRevision: null,
      evidence: {
        recommendationId,
        inventoryItemId: result.recommendation.inventory_item_id,
        supplierId: result.recommendation.supplier_id,
        countEventId: null,
        countedAt: null,
        projectedQuantity: null,
        canonicalUnit: null,
        providerWindowFrom: null,
        providerWindowTo: null,
        providerWindowCompletedAt: null,
        recipeRevisions: {},
        basis: "physical_count_reorder_policy",
        demandBasis: "manual_physical_stock"
      }
    });
  }
  return result.recommendation;
}

export async function dismissPurchaseRecommendation(restaurantId: string, recommendationId: string) {
  const result = await repository.dismissPurchaseRecommendation(restaurantId, recommendationId);
  return result.recommendation;
}

export async function generateSupplierOrderDraft(restaurantId: string, supplierId?: string) {
  void restaurantId;
  void supplierId;
  throw new Error("Supplier drafts are created only by the server-authoritative recommendation approval workflow.");
}

export async function undoPurchaseRecommendationAction(restaurantId: string, recommendationId: string) {
  const result = await repository.undoPurchaseRecommendationAction(restaurantId, recommendationId);
  return result.recommendation;
}

export async function fetchPurchaseDecisionPatterns(restaurantId: string) {
  return repository.fetchPurchaseDecisionPatterns(requireWorkflowId(restaurantId, "restaurant"));
}

/**
 * Orders availability must not depend on advisory memory. Invalid workspace
 * input still fails before the repository call; an isolated pattern-read
 * failure degrades to no advisory evidence while authoritative datasets load.
 */
export async function fetchAdvisoryPurchaseDecisionPatterns(restaurantId: string) {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  return resolveAdvisoryPurchaseDecisionPatterns(
    () => repository.fetchPurchaseDecisionPatterns(normalizedRestaurantId)
  );
}

export async function excludePurchaseDecisionEvent(restaurantId: string, eventId: string) {
  return repository.excludePurchaseDecisionEvent(
    requireWorkflowId(restaurantId, "restaurant"),
    requireWorkflowId(eventId, "purchase decision event")
  );
}

export async function fetchSupplierOrders(restaurantId: string) {
  return repository.fetchSupplierOrders(restaurantId);
}

export type { SupplierOrderDeliveryEvidence };
export type { SupplierConfirmationDeliveryApplyCandidate, ConfirmationDeliveryApplyResult };

export async function fetchSupplierOrderOperationalDetail(
  restaurantId: string,
  orderId: string
): Promise<{
  order: SupplierOrder;
  deliveryEvidence: SupplierOrderDeliveryEvidence[];
  confirmationDeliveryApply: SupplierConfirmationDeliveryApplyCandidate | null;
  confirmations: SupplierOrderConfirmationRecord[];
}> {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const normalizedOrderId = requireWorkflowId(orderId, "supplier order");
  const [order, history, restaurant, confirmations] = await Promise.all([
    repository.fetchSupplierOrder(normalizedRestaurantId, normalizedOrderId),
    repository.fetchSupplierDeliveryHistory(normalizedRestaurantId),
    repository.fetchRestaurant(normalizedRestaurantId),
    repository.fetchSupplierOrderConfirmations(normalizedRestaurantId, {
      supplierOrderId: normalizedOrderId
    })
  ]);
  if (order.restaurant_id !== normalizedRestaurantId) {
    throw new Error("Supplier order belongs to another restaurant.");
  }
  return {
    order,
    deliveryEvidence: buildSupplierOrderDeliveryEvidence({
      restaurantId: normalizedRestaurantId,
      restaurantTimeZone: restaurant.timezone,
      order,
      deliveries: history.deliveries,
      items: history.items
    }),
    confirmations,
    confirmationDeliveryApply: selectConfirmationDeliveryApplyCandidate({
      restaurantId: normalizedRestaurantId,
      orderId: normalizedOrderId,
      orderStatus: order.status,
      currentDeliveryDate: order.delivery_date,
      timeZone: restaurant.timezone,
      confirmations
    })
  };
}

/**
 * Latest receipt evidence keyed by supplier order id for Orders hub lane cards.
 * Read-only; never invents partial/discrepancy state without delivery rows.
 */
export async function fetchLatestSupplierOrderDeliveryEvidence(
  restaurantId: string
): Promise<Record<string, SupplierOrderDeliveryEvidence>> {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const [orders, history, restaurant] = await Promise.all([
    repository.fetchSupplierOrders(normalizedRestaurantId),
    repository.fetchSupplierDeliveryHistory(normalizedRestaurantId),
    repository.fetchRestaurant(normalizedRestaurantId)
  ]);
  return indexLatestSupplierOrderDeliveryEvidence({
    restaurantId: normalizedRestaurantId,
    restaurantTimeZone: restaurant.timezone,
    orders,
    deliveries: history.deliveries,
    items: history.items
  });
}

export async function applySupplierConfirmationDeliveryDate(
  restaurantId: string,
  input: { supplierOrderId: string; confirmationId: string }
): Promise<ConfirmationDeliveryApplyResult> {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const supplierOrderId = requireWorkflowId(input.supplierOrderId, "supplier order");
  const confirmationId = requireWorkflowId(input.confirmationId, "supplier confirmation");
  return repository.applySupplierConfirmationDeliveryDate(normalizedRestaurantId, {
    supplierOrderId,
    confirmationId
  });
}

export type { SupplierReliabilitySummary };

/**
 * Deterministic supplier performance from promised dates and verified receipt
 * evidence. This never changes supplier preference or ordering state.
 */
export async function fetchSupplierReliabilitySummary(
  restaurantId: string
): Promise<SupplierReliabilitySummary> {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const [orders, history, restaurant] = await Promise.all([
    repository.fetchSupplierOrders(normalizedRestaurantId),
    repository.fetchSupplierDeliveryHistory(normalizedRestaurantId),
    repository.fetchRestaurant(normalizedRestaurantId)
  ]);
  return buildSupplierReliabilitySummary({
    restaurantId: normalizedRestaurantId,
    restaurantTimeZone: restaurant.timezone,
    orders,
    deliveries: history.deliveries,
    items: history.items
  });
}

export type { SupplierSpendTrend, SupplierSpendTrendPoint };

/**
 * Supplier spend trend for the Orders hub. Prefers current MISE-004C purchase
 * line signed extended prices when they cover at least two transaction dates;
 * otherwise falls back to estimated sent-order cost from inventory unit costs.
 */
export async function fetchSupplierSpendTrend(restaurantId: string): Promise<SupplierSpendTrend> {
  const [orders, recommendationHistory, inventoryItems, restaurant, purchaseLines] = await Promise.all([
    repository.fetchSupplierOrders(restaurantId),
    repository.fetchRecommendationHistory(restaurantId),
    repository.fetchInventoryItems(restaurantId),
    repository.fetchRestaurant(restaurantId),
    repository.fetchPurchaseLines(restaurantId)
  ]);
  return resolveSupplierSpendTrend({
    restaurantId,
    purchaseLines,
    orders,
    recommendations: recommendationHistory,
    inventoryItems,
    options: {
      timeZone: restaurant.timezone,
      currency: restaurant.currency
    }
  });
}

/**
 * Evaluates whether pending recommendations have enough bounded evidence for
 * future automatic drafting or sending. This is intentionally read-only and
 * never changes recommendation or supplier-order state.
 */
export async function fetchOrderAutomationAssessment(
  restaurantId: string,
  supplierId: string,
  policy?: OrderAutomationPolicy
): Promise<OrderAutomationAssessment> {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const normalizedSupplierId = requireWorkflowId(supplierId, "supplier");

  const [suppliers, pendingRecommendations, recommendationHistory, inventoryItems, emailConnection, recipients] =
    await Promise.all([
      repository.fetchSuppliers(normalizedRestaurantId),
      repository.fetchPurchaseRecommendations(normalizedRestaurantId, "pending"),
      repository.fetchRecommendationHistory(normalizedRestaurantId),
      repository.fetchInventoryItems(normalizedRestaurantId),
      repository.fetchEmailConnectionState(normalizedRestaurantId),
      repository.fetchSupplierRecipients(normalizedRestaurantId)
    ]);
  const supplier = suppliers.find((candidate) => candidate.id === normalizedSupplierId);
  if (!supplier) throw new Error("Supplier not found.");
  const recipientConfigured = recipients.some(
    (recipient) =>
      recipient.supplier_id === normalizedSupplierId &&
      Boolean(recipient.email?.trim())
  );

  return assessOrderAutomation({
    restaurantId: normalizedRestaurantId,
    supplierId: normalizedSupplierId,
    supplierName: supplier.display_name,
    candidates: pendingRecommendations.filter(
      (recommendation) => recommendation.supplier_id === normalizedSupplierId
    ),
    inventoryItems,
    recommendationHistory,
    policy,
    delivery: {
      emailConnected: emailConnection?.status === "connected",
      supplierRecipientConfigured: recipientConfigured
    }
  });
}

export async function fetchEmailConnectionState(restaurantId: string) {
  return repository.fetchEmailConnectionState(requireWorkflowId(restaurantId, "restaurant"));
}

export async function connectRestaurantGmail(restaurantId: string): Promise<GmailConnectionWorkflowResult> {
  return repository.connectRestaurantGmail(requireWorkflowId(restaurantId, "restaurant"));
}

export async function disconnectRestaurantGmail(restaurantId: string): Promise<GmailDisconnectWorkflowResult> {
  return repository.disconnectRestaurantGmail(requireWorkflowId(restaurantId, "restaurant"));
}

export async function sendSupplierOrderEmail(
  restaurantId: string,
  orderId: string
): Promise<SupplierOrderEmailSendResult> {
  return repository.sendSupplierOrderEmail(
    requireWorkflowId(restaurantId, "restaurant"),
    requireWorkflowId(orderId, "supplier order")
  );
}

export function isGmailIntegrationError(error: unknown): error is GmailIntegrationError {
  return error instanceof GmailIntegrationError;
}

export async function fetchSupplierRecipients(restaurantId: string) {
  return repository.fetchSupplierRecipients(requireWorkflowId(restaurantId, "restaurant"));
}

export async function fetchSupplierRecipientDirectory(restaurantId: string) {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const [suppliers, recipients] = await Promise.all([
    repository.fetchSuppliers(normalizedRestaurantId),
    repository.fetchSupplierRecipients(normalizedRestaurantId)
  ]);
  return buildSupplierRecipientDirectory(
    normalizedRestaurantId,
    suppliers,
    recipients
  );
}

export async function saveSupplierRecipient(
  restaurantId: string,
  supplierId: string,
  email: string
) {
  const input = requireSupplierRecipientInput({
    restaurant_id: requireWorkflowId(restaurantId, "restaurant"),
    supplier_id: requireWorkflowId(supplierId, "supplier"),
    email
  });
  return repository.upsertSupplierRecipient(input);
}

export async function previewSupplierSendContent(restaurantId: string, orderId: string) {
  const normalizedRestaurantId = requireWorkflowId(restaurantId, "restaurant");
  const normalizedOrderId = requireWorkflowId(orderId, "supplier order");
  const preview = await repository.previewSupplierSendContent(
    normalizedRestaurantId,
    normalizedOrderId
  );
  if (
    preview.restaurantId !== normalizedRestaurantId ||
    preview.orderId !== normalizedOrderId
  ) {
    throw new Error("Supplier send preview failed restaurant scope validation.");
  }
  return preview;
}

/** @deprecated Use `previewSupplierSendContent`; retained for screen compatibility. */
export async function prepareSupplierEmailPayload(restaurantId: string, orderId: string) {
  return previewSupplierSendContent(restaurantId, orderId);
}

export function summarizeOrderQueue(
  restaurantId: string,
  recommendations: Awaited<ReturnType<typeof fetchPurchaseRecommendations>>,
  orders: Awaited<ReturnType<typeof fetchSupplierOrders>>
) {
  return buildOrderQueueSummary(restaurantId, recommendations, orders);
}

export async function fetchSupplierOrder(restaurantId: string, orderId: string) {
  return repository.fetchSupplierOrder(restaurantId, orderId);
}

export async function updateSupplierOrder(
  restaurantId: string,
  orderId: string,
  patch: Partial<Pick<SupplierOrder, "operator_note" | "delivery_date">>
) {
  const normalizedPatch = { ...patch };
  if (Object.prototype.hasOwnProperty.call(patch, "operator_note")) {
    normalizedPatch.operator_note = requireSupplierOperatorNote(patch.operator_note);
  }
  return repository.updateSupplierOrder(restaurantId, orderId, normalizedPatch);
}

export async function markSupplierOrderSent(restaurantId: string, orderId: string) {
  const { order, orderedRecommendations } = await repository.markSupplierOrderSent(restaurantId, orderId);
  return { order, orderedRecommendations };
}

function requireWorkflowId(value: string, label: string) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized || normalized.length > 128) throw new Error(`Missing ${label}.`);
  return normalized;
}
