import type {
  InventoryCountSessionDetail,
  InventoryItemCreateInput,
  InventoryItemPatch
} from "../../types/mise";
import {
  buildInventoryControlSummary,
  buildInventoryOutlooks,
  buildRecipeBaselineSummary,
  recommendationReason,
  shouldSuppressRecommendationForItem
} from "../domain/miseDomain";
import {
  assertInventoryItemCreateCapacity,
  findDuplicateInventoryItemName,
  planInventoryItemCreate
} from "../domain/inventoryItemCreate";
import {
  applyCountApprovalsToInventory,
  planCountSessionApprovals,
  summarizeCountSessionProgress
} from "../domain/inventoryCountSessions";
import { planInventoryTransfer, planStorageLocationCreate } from "../domain/inventoryTransfer";
import { buildInsightsFromData, buildRecommendationInserts } from "../domain/operationalSignals";
import {
  requireInventoryCountLineUpdates,
  requireInventoryCountSessionNote,
  requireInventoryItemCreateInput,
  requireInventoryItemPatch,
  requireInventoryTransferQuantity,
  requireRecipeBaselineQuantity,
  requireStorageLocationName,
  requireSupplierAuthorityId
} from "../miseValidation";
import { inventoryUnitsAreCompatible } from "../domain/inventoryUnits";
import {
  withPendingCountEvidence,
  type LedgerProjectionEvent
} from "../domain/inventoryCountAuthority";
import { demandFallbackForRestaurant } from "../demoData";
import {
  fetchInventoryLedgerEvidence,
  inventoryCountEvidenceFor
} from "./inventoryEvidence";
import { requirePilotCanRecommend } from "./pilotReadiness";
import { getMiseRepository } from "./repository";

const repository = getMiseRepository();

/**
 * Planning data plus the authoritative physical-count evidence that anchors it.
 * Every planning read goes through here so no path can fall back to
 * `inventory_items.last_updated` as proof that a count happened.
 */
async function fetchAnchoredPlanningData(restaurantId: string) {
  const [data, ledger] = await Promise.all([
    repository.fetchPlanningData(restaurantId),
    fetchInventoryLedgerEvidence(restaurantId)
  ]);
  return {
    ...data,
    ledgerEvents: ledger.events,
    ledgerComplete: ledger.complete,
    countEvidence: inventoryCountEvidenceFor({
      restaurantId,
      inventoryItems: data.inventoryItems,
      ledgerEvents: ledger.events,
      ledgerComplete: ledger.complete,
      timeZone: data.timeZone
    })
  };
}

/** Count evidence in the shape the operational-signals snapshot accepts. */
function signalCountEvidence(data: {
  ledgerEvents: readonly LedgerProjectionEvent[];
  ledgerComplete: boolean;
  timeZone: string;
}) {
  return {
    inventoryLedgerEvents: data.ledgerEvents,
    ledgerComplete: data.ledgerComplete,
    timeZone: data.timeZone
  };
}

export async function fetchInventoryItems(restaurantId: string) {
  return repository.fetchInventoryItems(restaurantId);
}

export async function fetchStorageLocations(restaurantId: string) {
  return repository.fetchStorageLocations(restaurantId);
}

export async function createStorageLocation(restaurantId: string, name: string) {
  const planned = planStorageLocationCreate({ name: requireStorageLocationName(name) });
  return repository.createStorageLocation(restaurantId, planned.name);
}

export async function fetchInventoryLocationBalances(restaurantId: string, itemId: string) {
  return repository.fetchInventoryLocationBalances(restaurantId, itemId);
}

export async function transferInventory(
  restaurantId: string,
  itemId: string,
  fromStorageLocationId: string,
  toStorageLocationId: string,
  quantity: number,
  note: string | null
) {
  const transferQuantity = requireInventoryTransferQuantity(quantity);
  const [item, locations, balances] = await Promise.all([
    repository.fetchInventoryItems(restaurantId).then((items) => items.find((entry) => entry.id === itemId)),
    repository.fetchStorageLocations(restaurantId),
    repository.fetchInventoryLocationBalances(restaurantId, itemId)
  ]);
  if (!item) {
    throw new Error("Inventory item not found.");
  }
  if (locations.length === 0) {
    throw new Error("Create a storage location before transferring stock.");
  }
  const main = locations.find((location) => location.name.toLowerCase() === "main") ?? locations[0]!;
  planInventoryTransfer({
    onHandQuantity: item.current_quantity,
    balances: balances.map((balance) => ({
      storageLocationId: balance.storage_location_id,
      quantity: balance.quantity
    })),
    fromStorageLocationId,
    toStorageLocationId,
    quantity: transferQuantity,
    note,
    mainStorageLocationId: main.id
  });
  return repository.transferInventory(
    restaurantId,
    itemId,
    fromStorageLocationId,
    toStorageLocationId,
    transferQuantity,
    typeof note === "string" && note.trim() ? note.trim() : null
  );
}

export async function reassignInventoryItemSupplier(
  restaurantId: string,
  itemId: string,
  supplierId: string
) {
  const normalizedRestaurantId = requireSupplierAuthorityId(restaurantId, "restaurant");
  const normalizedItemId = requireSupplierAuthorityId(itemId, "inventory item");
  const normalizedSupplierId = requireSupplierAuthorityId(supplierId);
  return repository.reassignInventoryItemSupplier(
    normalizedRestaurantId,
    normalizedItemId,
    normalizedSupplierId
  );
}

export async function createInventoryItem(restaurantId: string, input: InventoryItemCreateInput) {
  const normalizedRestaurantId = requireSupplierAuthorityId(restaurantId, "restaurant");
  const normalized = requireInventoryItemCreateInput(input);
  const planned = planInventoryItemCreate(normalized);
  const [data, recommendationHistory] = await Promise.all([
    fetchAnchoredPlanningData(normalizedRestaurantId),
    repository.fetchRecommendationHistory(normalizedRestaurantId)
  ]);
  assertInventoryItemCreateCapacity(data.inventoryItems.length);
  const duplicate = findDuplicateInventoryItemName(
    data.inventoryItems.map((item) => item.item_name),
    planned.item_name
  );
  if (duplicate) {
    throw new Error(`An inventory item named "${duplicate}" already exists.`);
  }

  const supplier = (await repository.fetchSuppliers(normalizedRestaurantId)).find(
    (entry) => entry.id === planned.supplier_id
  );
  if (!supplier) {
    throw new Error("Supplier is not part of this restaurant catalog.");
  }

  const createdForPlanning = {
    id: `pending_inventory_${planned.item_name}`,
    restaurant_id: normalizedRestaurantId,
    item_name: planned.item_name,
    category: planned.category,
    unit: planned.unit,
    current_quantity: planned.current_quantity,
    par_level: planned.par_level,
    reorder_threshold: planned.reorder_threshold,
    estimated_unit_cost: planned.estimated_unit_cost,
    supplier_id: supplier.id,
    supplier_name: supplier.display_name,
    last_updated: new Date().toISOString()
  };
  const planningInventory = [...data.inventoryItems, createdForPlanning];
  const recommendations = buildRecommendationInserts(
    normalizedRestaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    recommendationHistory,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings
  );
  const insights = buildInsightsFromData(
    normalizedRestaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings
  );
  return repository.createInventoryItemAndSignals(
    normalizedRestaurantId,
    {
      item_name: planned.item_name,
      category: planned.category,
      unit: planned.unit,
      current_quantity: planned.current_quantity,
      par_level: planned.par_level,
      reorder_threshold: planned.reorder_threshold,
      estimated_unit_cost: planned.estimated_unit_cost,
      supplier_id: planned.supplier_id
    },
    recommendations,
    insights
  );
}

/** Outlooks plus the count evidence that anchored them, for callers that need both. */
async function fetchAnchoredInventoryOutlooks(restaurantId: string) {
  const data = await fetchAnchoredPlanningData(restaurantId);
  return {
    countEvidence: data.countEvidence,
    outlooks: buildInventoryOutlooks(
      restaurantId,
      data.inventoryItems,
      data.sales,
      data.menuItemIngredients,
      data.operatingDate,
      demandFallbackForRestaurant(restaurantId),
      data.countEvidence,
      data.providerMappings
    )
  };
}

export async function fetchInventoryOutlookItems(restaurantId: string) {
  return (await fetchAnchoredInventoryOutlooks(restaurantId)).outlooks;
}

export function summarizeInventoryOutlooks(
  restaurantId: string,
  outlooks: Awaited<ReturnType<typeof fetchInventoryOutlookItems>>
) {
  return buildInventoryControlSummary(restaurantId, outlooks);
}

export async function fetchInventoryItemOutlook(restaurantId: string, itemId: string) {
  const outlooks = await fetchInventoryOutlookItems(restaurantId);
  const outlook = outlooks.find(({ item }) => item.id === itemId);
  if (!outlook) throw new Error("Inventory item not found");
  return outlook;
}

export async function fetchRecipeBaselineSummary(restaurantId: string) {
  const authorityRead = typeof repository.fetchRecipeAuthorities === "function"
    ? repository.fetchRecipeAuthorities(restaurantId)
    : Promise.resolve([]);
  const [data, authorities] = await Promise.all([
    repository.fetchPlanningData(restaurantId),
    authorityRead
  ]);
  const summary = buildRecipeBaselineSummary(
    restaurantId,
    data.sales,
    data.menuItemIngredients,
    data.inventoryItems,
    data.operatingDate,
    data.providerMappings
  );
  return {
    ...summary,
    items: summary.items.map((item) => {
      const mapping = data.menuItemIngredients.find((entry) =>
        entry.restaurant_id === restaurantId && entry.menu_item_name === item.menu_item_name
      );
      const authority = authorities.find((entry) =>
        entry.menuItemId === mapping?.menu_item_id
        || entry.menuItemName.trim().toLowerCase() === item.menu_item_name.trim().toLowerCase()
      );
      return {
        ...item,
        menuItemId: authority?.menuItemId ?? mapping?.menu_item_id ?? null,
        recipeRevision: authority?.recipeRevision ?? 0,
        confirmedRevision: authority?.confirmedRevision ?? null,
        confirmedAt: authority?.confirmedAt ?? null,
        authorityReady: authority?.ready ?? false
      };
    })
  };
}

export async function confirmRecipeBaselineComplete(
  restaurantId: string,
  menuItemId: string,
  expectedRevision: number
) {
  const normalizedRestaurantId = restaurantId.trim();
  const normalizedMenuItemId = menuItemId.trim();
  if (!normalizedRestaurantId) throw new Error("Missing restaurant workspace.");
  if (!normalizedMenuItemId) throw new Error("Missing menu item.");
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    throw new Error("Recipe revision is invalid.");
  }
  return repository.confirmRecipeComplete(
    normalizedRestaurantId,
    normalizedMenuItemId,
    expectedRevision
  );
}

export async function updateRecipeBaselineIngredient(
  restaurantId: string,
  mappingId: string,
  quantityUsedPerSale: number
) {
  const normalizedQuantity = requireRecipeBaselineQuantity(quantityUsedPerSale);
  const [data, recommendationHistory] = await Promise.all([
    fetchAnchoredPlanningData(restaurantId),
    repository.fetchRecommendationHistory(restaurantId)
  ]);
  const existing = data.menuItemIngredients.find((mapping) => mapping.id === mappingId);
  if (!existing) throw new Error("Recipe baseline mapping not found");
  const planningMappings = data.menuItemIngredients.map((mapping) =>
    mapping.id === mappingId ? { ...mapping, quantity_used_per_sale: normalizedQuantity } : mapping
  );
  const recommendations = buildRecommendationInserts(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    recommendationHistory,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  const insights = buildInsightsFromData(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  return repository.saveRecipeMappingAndSignals({
    restaurantId,
    mappingId: existing.id,
    menuItemName: existing.menu_item_name,
    inventoryItemId: existing.inventory_item_id,
    quantityUsedPerSale: normalizedQuantity,
    unit: existing.unit,
    expectedQuantity: existing.quantity_used_per_sale,
    recommendations,
    insights
  });
}

export async function addRecipeBaselineIngredient(
  restaurantId: string,
  input: {
    menuItemName: string;
    inventoryItemId: string;
    quantityUsedPerSale: number;
    unit: string;
  }
) {
  const menuItemName = input.menuItemName.trim();
  const inventoryItemId = input.inventoryItemId.trim();
  const unit = input.unit.trim();
  const quantityUsedPerSale = requireRecipeBaselineQuantity(input.quantityUsedPerSale);

  if (!menuItemName) throw new Error("Enter the POS menu item name.");
  if (!inventoryItemId) throw new Error("Choose an inventory item.");
  if (!unit) throw new Error("Inventory unit is required.");

  const [data, recommendationHistory] = await Promise.all([
    fetchAnchoredPlanningData(restaurantId),
    repository.fetchRecommendationHistory(restaurantId)
  ]);
  const inventoryItem = data.inventoryItems.find((item) => item.id === inventoryItemId);
  if (!inventoryItem) {
    throw new Error("Inventory item not found");
  }
  if (!inventoryUnitsAreCompatible(inventoryItem.unit, unit)) {
    throw new Error(`Recipe unit must match the inventory unit (${inventoryItem.unit}).`);
  }
  const existing = data.menuItemIngredients.find(
    (mapping) =>
      mapping.inventory_item_id === inventoryItemId &&
      mapping.menu_item_name.trim().toLowerCase() === menuItemName.toLowerCase()
  );
  const planningMapping = existing
    ? { ...existing, menu_item_name: menuItemName, quantity_used_per_sale: quantityUsedPerSale, unit }
    : {
        id: `pending_mapping_${inventoryItemId}`,
        restaurant_id: restaurantId,
        menu_item_name: menuItemName,
        inventory_item_id: inventoryItemId,
        quantity_used_per_sale: quantityUsedPerSale,
        unit
      };
  const planningMappings = existing
    ? data.menuItemIngredients.map((mapping) => mapping.id === existing.id ? planningMapping : mapping)
    : [...data.menuItemIngredients, planningMapping];
  const recommendations = buildRecommendationInserts(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    recommendationHistory,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  const insights = buildInsightsFromData(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  return repository.saveRecipeMappingAndSignals({
    restaurantId,
    mappingId: existing?.id ?? null,
    menuItemName,
    inventoryItemId,
    quantityUsedPerSale,
    unit,
    expectedQuantity: existing?.quantity_used_per_sale ?? null,
    recommendations,
    insights
  });
}

export async function deleteRecipeBaselineIngredient(restaurantId: string, mappingId: string) {
  const [data, recommendationHistory] = await Promise.all([
    fetchAnchoredPlanningData(restaurantId),
    repository.fetchRecommendationHistory(restaurantId)
  ]);
  const existing = data.menuItemIngredients.find((mapping) => mapping.id === mappingId);
  if (!existing) throw new Error("Recipe baseline mapping not found");
  const planningMappings = data.menuItemIngredients.filter((mapping) => mapping.id !== mappingId);
  const recommendations = buildRecommendationInserts(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    recommendationHistory,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings
  );
  const insights = buildInsightsFromData(
    restaurantId,
    data.inventoryItems,
    data.sales,
    planningMappings,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings
  );
  await repository.deleteRecipeMappingAndSignals({
    restaurantId,
    mappingId: existing.id,
    recommendations,
    insights
  });
}

export async function addInventoryItemToOrder(restaurantId: string, itemId: string) {
  const normalizedRestaurantId = restaurantId.trim();
  if (!normalizedRestaurantId) throw new Error("Missing restaurant workspace.");

  // Fail closed: manual add-to-order is still a purchase recommendation write.
  await requirePilotCanRecommend(normalizedRestaurantId);

  const existing = await repository.findPendingRecommendation(normalizedRestaurantId, itemId);
  if (existing) return existing;

  const [anchored, history] = await Promise.all([
    fetchAnchoredInventoryOutlooks(normalizedRestaurantId),
    repository.fetchRecommendationHistory(normalizedRestaurantId)
  ]);
  const outlook = anchored.outlooks.find((entry) => entry.item.id === itemId);
  if (!outlook) throw new Error("Inventory item not found");
  const { item, prediction } = outlook;
  if (prediction.countEvidence === "contaminated_projection") {
    throw new Error(
      "Record a new physical count for this item first. Its on-hand number came from an invalid future-dated count."
    );
  }
  if (shouldSuppressRecommendationForItem(normalizedRestaurantId, item, history, anchored.countEvidence)) {
    throw new Error("Update the inventory count first. This item was already handled.");
  }
  return repository.createPurchaseRecommendation({
    restaurant_id: normalizedRestaurantId,
    inventory_item_id: item.id,
    item_name: item.item_name,
    supplier_id: item.supplier_id,
    supplier_name: item.supplier_name,
    recommended_quantity: prediction.suggestedOrderQuantity,
    unit: item.unit,
    reason: recommendationReason(item, prediction),
    urgency: prediction.urgency,
    status: "pending",
    supplier_order_id: null
  });
}

export async function updateInventoryItem(restaurantId: string, itemId: string, patch: InventoryItemPatch) {
  const normalizedPatch = requireInventoryItemPatch(patch);
  const [data, recommendationHistory] = await Promise.all([
    fetchAnchoredPlanningData(restaurantId),
    repository.fetchRecommendationHistory(restaurantId)
  ]);
  const existing = data.inventoryItems.find((item) => item.id === itemId);
  if (!existing) throw new Error("Inventory item not found");
  const updatedForPlanning = {
    ...existing,
    ...normalizedPatch,
    last_updated: new Date().toISOString()
  };
  const planningInventory = data.inventoryItems.map((item) => item.id === itemId ? updatedForPlanning : item);
  const recommendations = buildRecommendationInserts(
    restaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    recommendationHistory,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  const insights = buildInsightsFromData(
    restaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    data.operatingDate,
    signalCountEvidence(data),
    data.providerMappings,
    data.supplierSchedules
  );
  return repository.updateInventoryItemAndSignals(
    restaurantId,
    itemId,
    existing.last_updated,
    normalizedPatch,
    recommendations,
    insights
  );
}

export async function fetchOpenInventoryCountSession(restaurantId: string) {
  return repository.fetchOpenInventoryCountSession(restaurantId);
}

export type BeginInventoryCountSessionResult = {
  detail: InventoryCountSessionDetail;
  resumed: boolean;
};

/**
 * Start a count session, or resume the restaurant's already-open session.
 * Covers stale Start UI, multi-device races, and hosted edge 409/500 wrapping of
 * the unique open-session guard.
 */
export async function beginOrResumeInventoryCountSession(
  restaurantId: string,
  note?: string | null
): Promise<BeginInventoryCountSessionResult> {
  const normalizedNote = requireInventoryCountSessionNote(note);
  const openBefore = await repository.fetchOpenInventoryCountSession(restaurantId);
  if (openBefore) {
    return { detail: openBefore, resumed: true };
  }
  try {
    const detail = await repository.beginInventoryCountSession(restaurantId, normalizedNote);
    return { detail, resumed: false };
  } catch (error) {
    const openAfter = await repository.fetchOpenInventoryCountSession(restaurantId);
    if (openAfter) {
      return { detail: openAfter, resumed: true };
    }
    throw error;
  }
}

export async function beginInventoryCountSession(restaurantId: string, note?: string | null) {
  const result = await beginOrResumeInventoryCountSession(restaurantId, note);
  return result.detail;
}

export async function saveInventoryCountLines(
  restaurantId: string,
  sessionId: string,
  lines: unknown
) {
  const normalizedLines = requireInventoryCountLineUpdates(lines);
  return repository.saveInventoryCountLines(restaurantId, sessionId, normalizedLines);
}

export async function submitInventoryCountSession(restaurantId: string, sessionId: string) {
  return repository.submitInventoryCountSession(restaurantId, sessionId);
}

export async function cancelInventoryCountSession(restaurantId: string, sessionId: string) {
  return repository.cancelInventoryCountSession(restaurantId, sessionId);
}

export async function approveInventoryCountSession(restaurantId: string, sessionId: string) {
  const [detail, data, recommendationHistory] = await Promise.all([
    repository.fetchInventoryCountSession(restaurantId, sessionId),
    fetchAnchoredPlanningData(restaurantId),
    repository.fetchRecommendationHistory(restaurantId)
  ]);
  if (detail.session.status !== "submitted") {
    throw new Error("Submit the count session before approving adjustments.");
  }
  const progress = summarizeCountSessionProgress(detail.lines);
  if (!progress.canApprove) {
    throw new Error("Count every item before approving the session.");
  }
  const approvals = planCountSessionApprovals({
    inventoryItems: data.inventoryItems,
    lines: detail.lines
  });
  const countedAt = new Date().toISOString();
  const planningInventory = applyCountApprovalsToInventory(
    data.inventoryItems,
    approvals,
    countedAt
  );
  // The count events for this approval are not on the ledger yet, so the recomputed
  // signals must be anchored to the count being approved rather than the previous one.
  const pendingCountEvidence = signalCountEvidence({
    timeZone: data.timeZone,
    ledgerComplete: data.ledgerComplete,
    ledgerEvents: withPendingCountEvidence(data.ledgerEvents, {
      restaurantId,
      inventoryItemIds: approvals.map((approval) => approval.inventoryItemId),
      countedAt
    })
  });
  const recommendations = buildRecommendationInserts(
    restaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    recommendationHistory,
    data.operatingDate,
    pendingCountEvidence,
    data.providerMappings,
    data.supplierSchedules
  );
  const insights = buildInsightsFromData(
    restaurantId,
    planningInventory,
    data.sales,
    data.menuItemIngredients,
    data.operatingDate,
    pendingCountEvidence,
    data.providerMappings,
    data.supplierSchedules
  );
  return repository.approveInventoryCountSession(
    restaurantId,
    sessionId,
    recommendations,
    insights
  );
}
