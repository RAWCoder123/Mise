import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "./inventoryUnits.ts";
import {
  buildInventoryCountEvidence,
  isSaleInDepletionWindow,
  missingInventoryCountEvidence,
  verifiedCountSupersedes,
  type LedgerProjectionEvent
} from "./inventoryCountAuthority.ts";
import { toDateKeyInTimeZone } from "../../utils/format.ts";
import type { InsightPresentationDescriptor } from "../../types/presentation.ts";
import {
applyMinimumOrderQuantity,
  coverageWithinLeadTime,
  normalizeLeadTimeDays,
  normalizeMinimumOrderQuantity
} from "./inventoryOrderPolicy.ts";
import {
  coverageExceedsShelfLife,
  normalizeShelfLifeDays
} from "./inventoryShelfLifePolicy.ts";
import {
  effectiveReorderThreshold,
  normalizeSafetyStock,
  projectedAtOrBelowSafetyStock
} from "./inventorySafetyStockPolicy.ts";
import {
  recipeDemandKey,
  saleDemandKey,
  saleMatchesRecipe,
  saleRequiresVerifiedProviderIdentity,
  type VerifiedProviderSaleMapping
} from "./providerSaleIdentity.ts";
import {
  coverageMissesNextDelivery,
  daysUntilNextDelivery,
  localMinutesInTimeZone,
  normalizeDeliveryDays,
  normalizeOrderCutoffMinutes,
  type SupplierDeliverySchedule
} from "./supplierDeliverySchedule.ts";
import { posSaleQuantityDelta } from "./posSaleQuantity.ts";
import {
  applyEstablishedPatternAdvisoryQuantity,
  describePurchaseDecisionAdvisoryQuantity,
  normalizePurchaseDecisionPattern,
  selectAdvisoryPurchaseDecisionPattern,
  type PurchaseDecisionPattern
} from "./purchaseDecisionMemory.ts";

export interface OperationalInventoryItem {
  id: string;
  restaurant_id: string;
  item_name: string;
  supplier_id: string;
  supplier_name: string;
  unit: string;
  current_quantity: number;
  par_level: number;
  reorder_threshold: number;
  lead_time_days?: number;
  minimum_order_quantity?: number;
  /** Expected usable shelf life in whole days. 0 / omitted means not configured. */
  shelf_life_days?: number;
  /** Minimum on-hand buffer. 0 / omitted means unused. */
  safety_stock?: number;
  canonical_unit?: string | null;
  canonical_unit_verification_status?: string | null;
  /**
   * Row mutation time. Not physical-count evidence: it moves for policy, cost, and
   * supplier edits. Planning freshness comes from `inventoryLedgerEvents` instead.
   */
  last_updated?: string;
}

export interface OperationalSale {
  restaurant_id: string;
  sale_date: string;
  item_name: string;
  quantity_sold: number;
  /** Positive quantity; `return` reverses depletion/demand. Defaults to sale. */
  record_kind?: "sale" | "return";
  sold_at?: string | null;
  source_pos?: string | null;
  provider_location_id?: string | null;
  provider_catalog_item_id?: string | null;
  provider_variation_id?: string | null;
}

export interface OperationalRecipeMapping {
  restaurant_id: string;
  menu_item_id?: string | null;
  menu_item_name: string;
  inventory_item_id: string;
  quantity_used_per_sale: number;
  unit: string;
}

export interface OperationalRecommendationHistory {
  inventory_item_id: string;
  recommended_quantity: number;
  unit: string;
  status: string;
  created_at: string;
}

export interface OperationalRecommendation {
  restaurant_id: string;
  inventory_item_id: string;
  item_name: string;
  supplier_id: string;
  supplier_name: string;
  recommended_quantity: number;
  unit: string;
  reason: string;
  urgency: "low" | "medium" | "high";
  status: "pending";
  supplier_order_id: null;
}

export interface OperationalInsight {
  id: string;
  restaurant_id: string;
  insight_type: "sales" | "inventory" | "waste" | "cost" | "prep" | "ordering";
  title: string;
  description: string;
  why_it_matters: string | null;
  recommended_action: string;
  severity: "info" | "warning" | "urgent";
  created_at: string;
  presentation: InsightPresentationDescriptor;
}

export interface OperationalPlanningSnapshot {
  restaurantId: string;
  operatingDate: string;
  inventoryItems: OperationalInventoryItem[];
  sales: OperationalSale[];
  menuItemIngredients: OperationalRecipeMapping[];
  providerMappings?: readonly VerifiedProviderSaleMapping[];
  recommendationHistory: OperationalRecommendationHistory[];
  /**
   * Optional MISE-004A/004B purchase-decision patterns. Hosted snapshots may
   * supply snake_case RPC rows or already-normalized domain patterns. Missing
   * or malformed rows never invent quantities.
   */
  purchaseDecisionPatterns?: readonly PurchaseDecisionPattern[] | readonly Record<string, unknown>[];
  /**
   * Ledger rows from the append-only inventory ledger. Count rows supply the
   * authoritative baseline; non-count rows are needed to prove the materialized
   * on-hand quantity followed the count boundary. Absent evidence keeps planning
   * fail-closed: nothing is treated as freshly counted.
   */
  inventoryLedgerEvents?: readonly LedgerProjectionEvent[];
  /** False when the caller's bounded ledger read was truncated. */
  ledgerComplete?: boolean;
  /** Restaurant timezone, used to place a count inside the correct operating day. */
  timeZone?: string | null;
  /**
   * Optional supplier delivery schedules keyed by supplier id. Absent or empty
   * schedules preserve pre-tip recommendation behavior.
   */
  supplierSchedules?: readonly OperationalSupplierSchedule[];
}

export interface OperationalSupplierSchedule {
  supplierId: string;
  deliveryDays?: readonly number[];
  orderCutoffMinutes?: number | null;
}

export function calculateOperationalSignals(snapshot: OperationalPlanningSnapshot) {
  const now = new Date().toISOString();
  const timeZone = snapshot.timeZone;
  const countEvidence = buildInventoryCountEvidence({
    restaurantId: snapshot.restaurantId,
    items: snapshot.inventoryItems.filter((item) => item.restaurant_id === snapshot.restaurantId),
    ledgerEvents: snapshot.inventoryLedgerEvents ?? [],
    ledgerComplete: snapshot.ledgerComplete,
    generatedAt: now,
    resolveOperatingDate: timeZone
      ? (iso) => toDateKeyInTimeZone(new Date(iso), timeZone)
      : undefined
  });
  const providerMappings = snapshot.providerMappings ?? [];
  const demand = historicalDailyDemand(
    snapshot.sales,
    snapshot.operatingDate,
    snapshot.menuItemIngredients,
    providerMappings
  );
  const todaySales = snapshot.sales.filter(
    (sale) => sale.restaurant_id === snapshot.restaurantId && sale.sale_date === snapshot.operatingDate
  );
  const handled = latestHandledByItem(snapshot.recommendationHistory);
  const learned = learnedQuantities(snapshot.recommendationHistory);
  const purchaseDecisionPatterns = normalizeSnapshotPatterns(snapshot.purchaseDecisionPatterns);
  const schedulesBySupplier = supplierScheduleMap(snapshot.supplierSchedules);
  const localMinutes = localMinutesInTimeZone(new Date(now), timeZone);
  const recommendations: OperationalRecommendation[] = [];
  const insights: OperationalInsight[] = [];

  for (const item of snapshot.inventoryItems.filter((entry) => entry.restaurant_id === snapshot.restaurantId)) {
    const mappings = snapshot.menuItemIngredients.filter(
      (mapping) =>
        mapping.restaurant_id === snapshot.restaurantId &&
        mapping.inventory_item_id === item.id &&
        inventoryUnitsAreCompatible(item.unit, mapping.unit)
    );
    const baselineUsage = mappings.reduce((sum, mapping) => {
      return sum + (demand.get(recipeDemandKey(mapping)) ?? 0) * finiteNonNegative(mapping.quantity_used_per_sale);
    }, 0);
    const itemCountEvidence =
      countEvidence.get(item.id) ?? missingInventoryCountEvidence(snapshot.restaurantId, item.id);
    // `current_quantity` here was last overwritten by an invalid future-dated count.
    // The numeric basis is untrustworthy, so this item produces no quantity-based
    // recommendation or insight until a real recount re-anchors the projection.
    if (itemCountEvidence.status === "contaminated") continue;
    // Prefer sold_at when present so midday counts only lose post-count demand.
    // Returns use signed quantity deltas so itemized refunds reverse depletion.
    const todayUsage = mappings.reduce((sum, mapping) => {
      const sold = todaySales
        .filter((sale) => saleMatchesRecipe(sale, mapping, providerMappings))
        .filter((sale) => isSaleInDepletionWindow(sale, snapshot.operatingDate, itemCountEvidence))
        .reduce((quantity, sale) => quantity + posSaleQuantityDelta(sale), 0);
      return sum + sold * finiteNonNegative(mapping.quantity_used_per_sale);
    }, 0);
    const projectedQuantity = Math.max(0, finiteNonNegative(item.current_quantity) - todayUsage);
    const safetyStock = normalizeSafetyStock(item.safety_stock);
    const threshold = effectiveReorderThreshold(item.reorder_threshold, safetyStock);
    const leadTimeDays = normalizeLeadTimeDays(item.lead_time_days);
    const minimumOrderQuantity = normalizeMinimumOrderQuantity(item.minimum_order_quantity);
    const isCritical = projectedQuantity <= 0;
    const isLow = !isCritical && projectedQuantity <= threshold;
    const coverage = baselineUsage > 0 ? projectedQuantity / baselineUsage : null;
    const leadTimeRisk =
      !isCritical && !isLow && coverageWithinLeadTime(coverage, leadTimeDays);
    const safetyStockRisk = projectedAtOrBelowSafetyStock(
      projectedQuantity,
      safetyStock,
      item.reorder_threshold
    );
    const schedule = schedulesBySupplier.get(item.supplier_id);
    const daysUntilDelivery = schedule
      ? daysUntilNextDelivery({
          operatingDate: snapshot.operatingDate,
          deliveryDays: schedule.deliveryDays,
          orderCutoffMinutes: schedule.orderCutoffMinutes,
          localMinutes
        })
      : null;
    const deliveryWindowRisk =
      !isCritical && !isLow && coverageMissesNextDelivery(coverage, daysUntilDelivery);
    const suggested = Math.max(1, Math.ceil(finiteNonNegative(item.par_level) - projectedQuantity));
    const recentHandled = handled.get(item.id);
    // Only a newer verified physical count releases a handled recommendation;
    // policy, cost, supplier, and metadata edits never do.
    const recountedAfterHandling = recentHandled
      ? verifiedCountSupersedes(itemCountEvidence, recentHandled.created_at)
      : false;

    if (
      (isCritical || isLow || leadTimeRisk || deliveryWindowRisk) &&
      (!recentHandled || recountedAfterHandling)
    ) {
      const patternAdvisory = applyEstablishedPatternAdvisoryQuantity({
        calculatedQuantity: suggested,
        parLevel: item.par_level,
        pattern: selectAdvisoryPurchaseDecisionPattern(purchaseDecisionPatterns, {
          inventoryItemId: item.id,
          supplierId: item.supplier_id,
          canonicalUnit:
            item.canonical_unit_verification_status === "verified" ? item.canonical_unit : null,
          recommendationSource: "mise_rules"
        })
      });
      const learnedQuantity = patternAdvisory.applied
        ? undefined
        : boundedLearnedQuantity(
            learned.get(`${item.id}\u001f${canonicalInventoryUnit(item.unit)}`),
            suggested,
            item.par_level
          );
      const quantity = applyMinimumOrderQuantity(
        patternAdvisory.applied ? patternAdvisory.quantity : learnedQuantity ?? suggested,
        minimumOrderQuantity
      );
      const baseReason = safetyStockRisk
        ? `${item.item_name} is at or below its ${round(safetyStock)} ${item.unit} safety stock. Mise recommends restoring it to par.`
        : deliveryWindowRisk
          ? `${item.item_name} has about ${round(coverage ?? 0)} service days of coverage, which may not last until the next ${item.supplier_name} delivery in ${daysUntilDelivery} day${daysUntilDelivery === 1 ? "" : "s"}.`
          : leadTimeRisk && coverage !== null
            ? `${item.item_name} has about ${round(coverage)} service days of projected coverage, at or below its ${leadTimeDays}-day supplier lead time.`
            : coverage === null
              ? `${item.item_name} is at or below its reorder level. Mise recommends restoring it to par.`
              : `${item.item_name} has about ${round(coverage)} service days of projected coverage based on mapped demand.`;
      const patternReason = describePurchaseDecisionAdvisoryQuantity(item.unit, patternAdvisory);
      const reason = patternReason
        ? `${baseReason} ${patternReason}`
        : learnedQuantity !== undefined && learnedQuantity !== suggested
          ? `${baseReason} Mise is using a stable median from recent approved orders: ${learnedQuantity} ${item.unit}.`
          : baseReason;
      recommendations.push({
        restaurant_id: snapshot.restaurantId,
        inventory_item_id: item.id,
        item_name: item.item_name,
        supplier_id: item.supplier_id,
        supplier_name: item.supplier_name,
        recommended_quantity: quantity,
        unit: item.unit,
        reason,
        urgency: isCritical ? "high" : "medium",
        status: "pending",
        supplier_order_id: null
      });
      insights.push({
        id: `insight_low_${item.id}`,
        restaurant_id: snapshot.restaurantId,
        insight_type: "inventory",
        title: isCritical
          ? `${item.item_name} may run out today`
          : safetyStockRisk
            ? `${item.item_name} is at or below safety stock`
            : deliveryWindowRisk
              ? `${item.item_name} may not cover the next delivery window`
              : leadTimeRisk
                ? `${item.item_name} may not cover supplier lead time`
                : `${item.item_name} is below its normal level`,
        description: `${item.item_name} is projected at ${round(projectedQuantity)} ${item.unit} after mapped POS demand.`,
        why_it_matters: safetyStockRisk
          ? "The safety stock buffer is meant to absorb demand spikes and delivery delays."
          : deliveryWindowRisk
            ? "Waiting past the supplier delivery schedule can create a stockout gap before the next truck."
            : leadTimeRisk
              ? "Waiting until the reorder threshold may leave a stockout gap while the supplier delivers."
              : "This can interrupt prep or force an 86 mid-service.",
        recommended_action: `Check the walk-in, then add ${quantity} ${item.unit} on the next ${item.supplier_name} ticket.`,
        severity: isCritical ? "urgent" : "warning",
        created_at: now,
        presentation: {
          code: "insight.rule.inventory.stock_risk",
          values: {
            itemName: item.item_name,
            projectedQuantity,
            unit: item.unit,
            supplierName: item.supplier_name,
            suggestedOrderQuantity: quantity,
            status: isCritical ? "Critical" : "Low",
            ...(safetyStockRisk ? { safetyStock } : {})
          }
        }
      });
    } else if (baselineUsage > 0) {
      const coverage = projectedQuantity / baselineUsage;
      const shelfLifeDays = normalizeShelfLifeDays(item.shelf_life_days);
      const overstockedByShelfLife = coverageExceedsShelfLife(coverage, shelfLifeDays);
      const overstockedByHeuristic = shelfLifeDays <= 0 && projectedQuantity > baselineUsage * 3;
      if (overstockedByShelfLife || overstockedByHeuristic) {
        insights.push({
          id: `insight_overstock_${item.id}`,
          restaurant_id: snapshot.restaurantId,
          insight_type: "waste",
          title: `${item.item_name} may be overstocked`,
          description: overstockedByShelfLife
            ? `${round(projectedQuantity)} ${item.unit} is about ${round(coverage)} service days of mapped demand, above the ${shelfLifeDays}-day shelf life.`
            : `${round(projectedQuantity)} ${item.unit} is more than three service days of mapped demand.`,
          why_it_matters: overstockedByShelfLife
            ? "Projected coverage exceeds the configured shelf life, so spoilage risk is rising."
            : "Extra on hand can spoil or tie up cash before the next rush needs it.",
          recommended_action: `Skip or trim the next ${item.item_name.toLowerCase()} order unless tonight’s sales stay hot.`,
          severity: "info",
          created_at: now,
          presentation: {
            code: "insight.rule.waste.overstock",
            values: {
              itemName: item.item_name,
              quantity: projectedQuantity,
              unit: item.unit,
              ...(overstockedByShelfLife ? { shelfLifeDays, daysCoverage: coverage } : {})
            }
          }
        });
      }
    }
  }

  const unverifiedProviderSales = todaySales.filter((sale) => {
    if (!saleRequiresVerifiedProviderIdentity(sale)) return false;
    return !snapshot.menuItemIngredients.some((mapping) => saleMatchesRecipe(sale, mapping, providerMappings));
  });
  if (unverifiedProviderSales.length > 0) {
    insights.push({
      id: `insight_pos_mapping_unverified_${snapshot.restaurantId}`,
      restaurant_id: snapshot.restaurantId,
      insight_type: "sales",
      title: "POS recipe mappings need review",
      description: `${unverifiedProviderSales.length} provider sale line${unverifiedProviderSales.length === 1 ? "" : "s"} cannot deplete inventory until its catalog identity is verified.`,
      why_it_matters: "Mise keeps unverified provider sales in reporting but excludes them from recipe consumption.",
      recommended_action: "Verify the POS catalog mapping before using these sales for inventory planning.",
      severity: "warning",
      created_at: now,
      presentation: {
        code: "insight.rule.sales.demand_rising",
        values: { itemName: "POS mapping review", liftPercent: unverifiedProviderSales.length }
      }
    });
  }

  for (const sale of todaySales) {
    const baseline = demand.get(normalizeKey(sale.item_name));
    if (!baseline || sale.quantity_sold < baseline * 1.2) continue;
    const lift = Math.round(((sale.quantity_sold - baseline) / baseline) * 100);
    insights.push({
      id: `insight_spike_${normalizeKey(sale.item_name).replace(/\s+/g, "_")}`,
      restaurant_id: snapshot.restaurantId,
      insight_type: "sales",
      title: `${sale.item_name} demand is rising`,
      description: `${sale.item_name} sold ${lift}% more than its recent service-day baseline.`,
      why_it_matters: "Pull prep forward or you may 86 linked dishes before the next order lands.",
      recommended_action: `Before the next prep window, confirm walk-in counts for ingredients tied to ${sale.item_name.toLowerCase()}.`,
      severity: "warning",
      created_at: now,
      presentation: {
        code: "insight.rule.sales.demand_rising",
        values: {
          itemName: sale.item_name,
          liftPercent: lift
        }
      }
    });
  }

  const topSale = [...todaySales].sort((a, b) => b.quantity_sold - a.quantity_sold)[0];
  if (topSale) {
    const lowLinked = snapshot.inventoryItems.find((item) => {
      if (item.restaurant_id !== snapshot.restaurantId) return false;
      const linked = snapshot.menuItemIngredients.some(
        (mapping) =>
          mapping.restaurant_id === snapshot.restaurantId &&
          mapping.inventory_item_id === item.id &&
          saleMatchesRecipe(topSale, mapping, providerMappings)
      );
      if (!linked) return false;
      return insights.some(
        (insight) =>
          insight.id === `insight_low_${item.id}` &&
          (insight.severity === "urgent" || insight.severity === "warning")
      );
    });
    if (lowLinked) {
      insights.push({
        id: `insight_prep_${normalizeKey(topSale.item_name).replace(/\s+/g, "_")}`,
        restaurant_id: snapshot.restaurantId,
        insight_type: "prep",
        title: `${topSale.item_name} depends on low stock`,
        description: `${topSale.item_name} is selling hard and uses ${lowLinked.item_name.toLowerCase()}, which is already below reorder.`,
        why_it_matters: "A top seller can get 86'd mid-service if this ingredient runs out.",
        recommended_action: `Before prep, put ${lowLinked.item_name.toLowerCase()} on the next ${lowLinked.supplier_name} ticket.`,
        severity: "urgent",
        created_at: now,
        presentation: {
          code: "insight.rule.prep.low_stock",
          values: {
            menuItemName: topSale.item_name,
            inventoryItemName: lowLinked.item_name,
            supplierName: lowLinked.supplier_name
          }
        }
      });
    }
  }

  return { recommendations: recommendations.slice(0, 250), insights: dedupeInsights(insights).slice(0, 8) };
}

export function buildRecommendationInserts(
  restaurantId: string,
  inventoryItems: OperationalInventoryItem[],
  sales: OperationalSale[],
  menuItemIngredients: OperationalRecipeMapping[],
  recommendationHistory: OperationalRecommendationHistory[] = [],
  operatingDate = new Date().toISOString().slice(0, 10),
  countEvidence: {
    inventoryLedgerEvents?: readonly LedgerProjectionEvent[];
    ledgerComplete?: boolean;
    timeZone?: string | null;
    purchaseDecisionPatterns?: OperationalPlanningSnapshot["purchaseDecisionPatterns"];
  } = {},
  providerMappings: readonly VerifiedProviderSaleMapping[] = [],
  supplierSchedules: readonly OperationalSupplierSchedule[] = []
) {
  return calculateOperationalSignals({
    restaurantId,
    operatingDate,
    inventoryItems,
    sales,
    menuItemIngredients,
    recommendationHistory,
    inventoryLedgerEvents: countEvidence.inventoryLedgerEvents,
    ledgerComplete: countEvidence.ledgerComplete,
    timeZone: countEvidence.timeZone,
    purchaseDecisionPatterns: countEvidence.purchaseDecisionPatterns,
    providerMappings,
    supplierSchedules
  }).recommendations;
}

export function buildInsightsFromData(
  restaurantId: string,
  inventoryItems: OperationalInventoryItem[],
  sales: OperationalSale[],
  menuItemIngredients: OperationalRecipeMapping[],
  operatingDate = new Date().toISOString().slice(0, 10),
  countEvidence: {
    inventoryLedgerEvents?: readonly LedgerProjectionEvent[];
    ledgerComplete?: boolean;
    timeZone?: string | null;
  } = {},
  providerMappings: readonly VerifiedProviderSaleMapping[] = [],
  supplierSchedules: readonly OperationalSupplierSchedule[] = []
) {
  return calculateOperationalSignals({
    restaurantId,
    operatingDate,
    inventoryItems,
    sales,
    menuItemIngredients,
    recommendationHistory: [],
    inventoryLedgerEvents: countEvidence.inventoryLedgerEvents,
    ledgerComplete: countEvidence.ledgerComplete,
    timeZone: countEvidence.timeZone,
    providerMappings,
    supplierSchedules
  }).insights;
}

function supplierScheduleMap(
  schedules: readonly OperationalSupplierSchedule[] | undefined
): Map<string, SupplierDeliverySchedule> {
  const result = new Map<string, SupplierDeliverySchedule>();
  for (const entry of schedules ?? []) {
    if (!entry?.supplierId || typeof entry.supplierId !== "string") continue;
    result.set(entry.supplierId, {
      deliveryDays: normalizeDeliveryDays(entry.deliveryDays),
      orderCutoffMinutes: normalizeOrderCutoffMinutes(entry.orderCutoffMinutes)
    });
  }
  return result;
}

function historicalDailyDemand(
  sales: OperationalSale[],
  operatingDate: string,
  _mappings: OperationalRecipeMapping[],
  providerMappings: readonly VerifiedProviderSaleMapping[]
) {
  const days = [...new Set(sales.filter((sale) => sale.sale_date < operatingDate).map((sale) => sale.sale_date))]
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 28);
  if (days.length < 7) return new Map<string, number>();
  const selectedDays = new Set(days);
  const totals = new Map<string, Map<string, number>>();
  for (const sale of sales) {
    if (!selectedDays.has(sale.sale_date) || sale.quantity_sold <= 0) continue;
    const key = saleDemandKey(sale, providerMappings);
    if (!key) continue;
    const daily = totals.get(key) ?? new Map<string, number>();
    daily.set(sale.sale_date, (daily.get(sale.sale_date) ?? 0) + posSaleQuantityDelta(sale));
    totals.set(key, daily);
  }
  const result = new Map<string, number>();
  for (const [key, daily] of totals) {
    if (daily.size < 3) continue;
    result.set(key, robustAverage(days.map((day) => Math.max(0, daily.get(day) ?? 0))));
  }
  return result;
}

function robustAverage(values: number[]) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const trimmed = sorted.length >= 10 ? sorted.slice(1, -1) : sorted;
  return trimmed.length ? trimmed.reduce((sum, value) => sum + value, 0) / trimmed.length : 0;
}

function latestHandledByItem(history: OperationalRecommendationHistory[]) {
  const result = new Map<string, OperationalRecommendationHistory>();
  history
    .filter((entry) => ["approved", "dismissed", "ordered"].includes(entry.status))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .forEach((entry) => {
      if (!result.has(entry.inventory_item_id)) result.set(entry.inventory_item_id, entry);
    });
  return result;
}

function normalizeSnapshotPatterns(
  patterns: OperationalPlanningSnapshot["purchaseDecisionPatterns"]
): PurchaseDecisionPattern[] {
  if (!patterns?.length) return [];
  const normalized: PurchaseDecisionPattern[] = [];
  for (const entry of patterns) {
    try {
      if (
        entry &&
        typeof entry === "object" &&
        "inventoryItemId" in entry &&
        "evidenceStrength" in entry &&
        "medianQuantityRatio" in entry
      ) {
        normalized.push(entry as PurchaseDecisionPattern);
        continue;
      }
      normalized.push(normalizePurchaseDecisionPattern(entry as Record<string, unknown>));
    } catch {
      // Malformed advisory rows are skipped; they must never invent quantities.
    }
  }
  return normalized;
}

function learnedQuantities(history: OperationalRecommendationHistory[]) {
  const samples = new Map<string, number[]>();
  const oldest = Date.now() - 180 * 86_400_000;
  for (const entry of history.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    if (!["approved", "ordered"].includes(entry.status)) continue;
    const timestamp = Date.parse(entry.created_at);
    if (!Number.isFinite(timestamp) || timestamp < oldest || timestamp > Date.now() + 86_400_000) continue;
    const key = `${entry.inventory_item_id}\u001f${canonicalInventoryUnit(entry.unit)}`;
    const values = samples.get(key) ?? [];
    if (values.length < 8 && entry.recommended_quantity > 0) values.push(entry.recommended_quantity);
    samples.set(key, values);
  }
  const result = new Map<string, number>();
  for (const [key, values] of samples) {
    if (values.length < 3) continue;
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    result.set(key, values.length % 2 ? values[middle]! : (values[middle - 1]! + values[middle]!) / 2);
  }
  return result;
}

function boundedLearnedQuantity(learned: number | undefined, calculated: number, par: number) {
  if (!learned || !Number.isFinite(learned)) return undefined;
  const minimum = Math.max(1, calculated * 0.5);
  const maximum = Math.max(calculated * 1.75, par * 1.25, 1);
  return learned >= minimum && learned <= maximum ? Math.max(1, Math.ceil(learned)) : undefined;
}

function dedupeInsights(insights: OperationalInsight[]) {
  const seen = new Set<string>();
  return insights.filter((insight) => {
    const key = `${insight.insight_type}\u001f${insight.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function finiteNonNegative(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function normalizeKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
