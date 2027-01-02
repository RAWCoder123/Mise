import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from "expo-router";
import {
  ArrowDownRight,
  ArrowLeft,
  ClipboardList,
  PackageCheck,
  Save
} from "lucide-react-native";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { ActionIcon } from "../../components/ui/ActionIcon";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { OperationalHero } from "../../components/ui/OperationalHero";
import { Screen } from "../../components/ui/Screen";
import { FilterRow, type SegmentOption } from "../../components/ui/SegmentedControl";
import { RetryNotice, StatusNotice } from "../../components/ui/StatusNotice";
import { colors, icon, iconStroke, inventoryStatusColors, radii } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import { localizeInventoryPrediction } from "../../i18n/inventoryPresentation";
import type { MessageKey } from "../../i18n/catalog";
import type { InventoryOutboxEntry } from "../../services/domain/inventoryOutbox";
import { inventoryEventReasonMessageKey } from "../../services/domain/inventoryEventTransport";
import {
  checkDecreasingInventoryFitsOnHand,
  checkIncreasingInventoryFitsOnHand
} from "../../services/domain/inventoryOnHandGuard";
import {
  addInventoryItemToOrder,
  createStorageLocation,
  fetchInventoryItemOutlook,
  fetchInventoryLocationBalances,
  fetchQueuedInventoryEvents,
  fetchStorageLocations,
  flushQueuedInventoryEvents,
  isPilotReadinessBlockedError,
  isPilotReadinessUnavailableError,
  queueInventoryPurchaseUnitOperation,
  transferInventory,
  updateInventoryItem
} from "../../services/miseService";
import { normalizeInventoryDetailItemName } from "../../services/domain/presentationInventoryDetailItemNameIdentity";
import { normalizeInventoryDetailSupplierName } from "../../services/domain/presentationInventoryDetailSupplierNameIdentity";
import { isOperatorPurchaseUnitReady } from "../../services/domain/inventoryOperatorQuantity";
import { reconcileLocationBalancesForDisplay } from "../../services/domain/inventoryTransfer";
import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../../services/presentation/hubLoadState";
import { resolveVerifiedCanonicalConversion } from "../../services/presentation/inventoryCanonicalConversionPresentation";
import {
  canManageRestaurantData,
  canManageStorageLocations,
  canRecordInventoryWaste,
  canTransferInventory
} from "../../services/tenantAccess";
import { operatingLimits } from "../../services/miseValidation";
import {
  parseInventoryOperatorAction,
  resolveInventoryOperatorAction,
  type InventoryOperatorAction
} from "../../services/domain/inventoryOperatorAction";
import {
  STOCKOUT_REASON_CODES,
  stockoutReasonMessageKey,
  type StockoutReasonCode
} from "../../services/domain/stockoutReasonCodes";
import {
  WASTE_REASON_CODES,
  type WasteReasonCode,
  wasteReasonMessageKey
} from "../../services/domain/wasteReasonCodes";
import type {
  InventoryItem,
  InventoryLocationBalance,
  InventoryOutlookItem,
  StorageLocation
} from "../../types/mise";
import { captureMiseError } from "../../services/telemetry";
import { statusTone } from "../../utils/inventory";

function firstSearchParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

type InventoryDetailSettingsDraft = {
  parLevel: string;
  reorderThreshold: string;
  leadTimeDays: string;
  minimumOrderQuantity: string;
  shelfLifeDays: string;
  safetyStock: string;
};

function emptyInventoryDetailSettingsDraft(): InventoryDetailSettingsDraft {
  return {
    parLevel: "",
    reorderThreshold: "",
    leadTimeDays: "",
    minimumOrderQuantity: "",
    shelfLifeDays: "",
    safetyStock: ""
  };
}

function formatInventoryDetailSettingsDraft(
  item: InventoryItem,
  formatNumber: ReturnType<typeof useLocale>["formatNumber"]
): InventoryDetailSettingsDraft {
  return {
    parLevel: formatNumber(item.par_level, { maximumFractionDigits: 2, useGrouping: false }),
    reorderThreshold: formatNumber(item.reorder_threshold, {
      maximumFractionDigits: 2,
      useGrouping: false
    }),
    leadTimeDays: formatNumber(item.lead_time_days ?? 0, {
      maximumFractionDigits: 0,
      useGrouping: false
    }),
    minimumOrderQuantity: formatNumber(item.minimum_order_quantity ?? 0, {
      maximumFractionDigits: 2,
      useGrouping: false
    }),
    shelfLifeDays: formatNumber(item.shelf_life_days ?? 0, {
      maximumFractionDigits: 0,
      useGrouping: false
    }),
    safetyStock: formatNumber(item.safety_stock ?? 0, {
      maximumFractionDigits: 2,
      useGrouping: false
    })
  };
}

function mergeInventoryDetailSettingsDraft(
  current: InventoryDetailSettingsDraft,
  baseline: InventoryDetailSettingsDraft,
  next: InventoryDetailSettingsDraft
): InventoryDetailSettingsDraft {
  return {
    parLevel: current.parLevel === baseline.parLevel ? next.parLevel : current.parLevel,
    reorderThreshold:
      current.reorderThreshold === baseline.reorderThreshold
        ? next.reorderThreshold
        : current.reorderThreshold,
    leadTimeDays: current.leadTimeDays === baseline.leadTimeDays ? next.leadTimeDays : current.leadTimeDays,
    minimumOrderQuantity:
      current.minimumOrderQuantity === baseline.minimumOrderQuantity
        ? next.minimumOrderQuantity
        : current.minimumOrderQuantity,
    shelfLifeDays:
      current.shelfLifeDays === baseline.shelfLifeDays ? next.shelfLifeDays : current.shelfLifeDays,
    safetyStock: current.safetyStock === baseline.safetyStock ? next.safetyStock : current.safetyStock
  };
}

export default function InventoryDetailScreen() {
  const { formatDate, formatNumber, parseNumber, t } = useLocale();
  const params = useLocalSearchParams<{ id: string; operation?: string | string[] }>();
  const id = firstSearchParam(params.id);
  const navigation = useNavigation();
  const { memberships, restaurant } = useMiseSession();
  const canManage = canManageRestaurantData(memberships, restaurant?.id);
  const canRecordWaste = canRecordInventoryWaste(memberships, restaurant?.id);
  const staffWasteOnly = canRecordWaste && !canManage;
  const requestedOperation = parseInventoryOperatorAction(firstSearchParam(params.operation));
  const initialOperation = resolveInventoryOperatorAction({
    requested: requestedOperation,
    staffWasteOnly
  });
  const canTransfer = canTransferInventory(memberships, restaurant?.id);
  const canManageLocations = canManageStorageLocations(memberships, restaurant?.id);
  const [outlook, setOutlook] = useState<InventoryOutlookItem | null>(null);
  const [queueEntries, setQueueEntries] = useState<InventoryOutboxEntry[]>([]);
  const [operation, setOperation] = useState<InventoryOperatorAction>(initialOperation);
  const [quantityText, setQuantityText] = useState("");
  const [expiresOnText, setExpiresOnText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [wasteReason, setWasteReason] = useState<WasteReasonCode | null>(null);
  const [stockoutReason, setStockoutReason] = useState<StockoutReasonCode | null>(null);
  const [parLevel, setParLevel] = useState("");
  const [reorderThreshold, setReorderThreshold] = useState("");
  const [leadTimeDays, setLeadTimeDays] = useState("");
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState("");
  const [shelfLifeDays, setShelfLifeDays] = useState("");
  const [safetyStock, setSafetyStock] = useState("");
  const [quantityError, setQuantityError] = useState<string | undefined>();
  const [settingErrors, setSettingErrors] = useState<InventorySettingErrors>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [submittingOperation, setSubmittingOperation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [messageIsError, setMessageIsError] = useState(false);
  const [loadedRestaurantId, setLoadedRestaurantId] = useState<string | null>(null);
  // Restaurant-scoped so a retry never clears hub error before accepted success,
  // and a switch never carries restaurant A's failure into restaurant B.
  const [hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId] = useState<string | null>(null);
  const [storageLocations, setStorageLocations] = useState<StorageLocation[]>([]);
  const [locationBalances, setLocationBalances] = useState<InventoryLocationBalance[]>([]);
  const [fromStorageLocationId, setFromStorageLocationId] = useState("");
  const [toStorageLocationId, setToStorageLocationId] = useState("");
  const [transferQuantity, setTransferQuantity] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [newLocationName, setNewLocationName] = useState("");
  const [transferErrors, setTransferErrors] = useState<TransferFieldErrors>({});
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [addingLocation, setAddingLocation] = useState(false);
  const [operationStorageLocationId, setOperationStorageLocationId] = useState("");
  const requestIdRef = useRef(0);
  const inFlightLoadRequestIdRef = useRef<number | null>(null);
  const hasSuccessfullyLoadedRef = useRef(false);
  const loadedItemIdRef = useRef<string | null>(null);
  const settingsBaselineRef = useRef<InventoryDetailSettingsDraft>(emptyInventoryDetailSettingsDraft());
  const settingsDraftRef = useRef<InventoryDetailSettingsDraft>(emptyInventoryDetailSettingsDraft());
  const activeRestaurantIdRef = useRef<string | null>(restaurant?.id ?? null);
  activeRestaurantIdRef.current = restaurant?.id ?? null;
  settingsDraftRef.current = {
    parLevel,
    reorderThreshold,
    leadTimeDays,
    minimumOrderQuantity,
    shelfLifeDays,
    safetyStock
  };

  const applySettingsDraft = useCallback((draft: InventoryDetailSettingsDraft) => {
    setParLevel(draft.parLevel);
    setReorderThreshold(draft.reorderThreshold);
    setLeadTimeDays(draft.leadTimeDays);
    setMinimumOrderQuantity(draft.minimumOrderQuantity);
    setShelfLifeDays(draft.shelfLifeDays);
    setSafetyStock(draft.safetyStock);
  }, []);

  const load = useCallback(async () => {
    if (!restaurant || !id) {
      setLoading(false);
      setMessage(t("inventory.detail.noWorkspace"));
      setMessageIsError(true);
      return;
    }
    const restaurantId = restaurant.id;
    const itemId = id;
    const requestId = ++requestIdRef.current;
    inFlightLoadRequestIdRef.current = requestId;
    const soft = hasSuccessfullyLoadedRef.current && loadedItemIdRef.current === itemId;
    // Soft refresh keeps local drafts; always show loading so the missing-item
    // fallback cannot flash while readiness is invalidated (Greptile P1).
    setLoading(true);
    setMessage(null);
    setMessageIsError(false);
    if (soft) {
      // Invalidate readiness during soft refresh so mutations stay closed until proof returns.
      setLoadedRestaurantId(null);
    }
    // Do not clear hubLoadErrorRestaurantId here: an in-flight retry must keep the hub
    // unavailable until an accepted success lands (Greptile P1 soft-refresh fail-closed).
    try {
      const [nextOutlook, nextQueue, nextLocations, nextBalances] = await Promise.all([
        fetchInventoryItemOutlook(restaurantId, itemId),
        fetchQueuedInventoryEvents(restaurantId),
        fetchStorageLocations(restaurantId),
        fetchInventoryLocationBalances(restaurantId, itemId)
      ]);
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      setOutlook(nextOutlook);
      setQueueEntries(nextQueue.filter((entry) => entry.event.inventoryItemId === itemId));
      setStorageLocations(nextLocations);
      setLocationBalances(nextBalances);
      const main =
        nextLocations.find((location) => location.name.toLowerCase() === "main") ?? nextLocations[0];
      const secondary =
        nextLocations.find((location) => location.id !== main?.id) ?? nextLocations[1] ?? null;
      setFromStorageLocationId((current) =>
        current && nextLocations.some((location) => location.id === current)
          ? current
          : main?.id ?? ""
      );
      setToStorageLocationId((current) =>
        current &&
        nextLocations.some((location) => location.id === current) &&
        current !== (main?.id ?? "")
          ? current
          : secondary?.id ?? ""
      );
      setOperationStorageLocationId((current) =>
        current && nextLocations.some((location) => location.id === current)
          ? current
          : main?.id ?? ""
      );
      setLoadedRestaurantId(restaurantId);
      setHubLoadErrorRestaurantId(null);
      loadedItemIdRef.current = itemId;
      hasSuccessfullyLoadedRef.current = true;
      // Soft refresh must preserve operator-entered settings and ops drafts.
      if (nextOutlook) {
        const nextSettings = formatInventoryDetailSettingsDraft(nextOutlook.item, formatNumber);
        if (soft) {
          const merged = mergeInventoryDetailSettingsDraft(
            settingsDraftRef.current,
            settingsBaselineRef.current,
            nextSettings
          );
          applySettingsDraft(merged);
        } else {
          applySettingsDraft(nextSettings);
          setSettingErrors({});
        }
        settingsBaselineRef.current = nextSettings;
      }
    } catch (loadFailure) {
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      // Fail closed for display/actions, but keep local drafts and prior outlook for retry.
      captureMiseError(loadFailure, {
        flow: "inventory-detail",
        operation: "load",
        restaurant_id: restaurantId
      });
      setHubLoadErrorRestaurantId(restaurantId);
      setMessage(t("inventory.detail.loadError"));
      setMessageIsError(true);
      if (!soft) {
        setOutlook(null);
        setQueueEntries([]);
        setStorageLocations([]);
        setLocationBalances([]);
      }
    } finally {
      if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) {
        if (inFlightLoadRequestIdRef.current === requestId) {
          inFlightLoadRequestIdRef.current = null;
        }
        setLoading(false);
      }
    }
  }, [applySettingsDraft, formatNumber, id, restaurant?.id, t]);

  useEffect(() => {
    requestIdRef.current += 1;
    inFlightLoadRequestIdRef.current = null;
    hasSuccessfullyLoadedRef.current = false;
    loadedItemIdRef.current = null;
    settingsBaselineRef.current = emptyInventoryDetailSettingsDraft();
    setLoadedRestaurantId(null);
    setHubLoadErrorRestaurantId(null);
    setOutlook(null);
    setQueueEntries([]);
    setStorageLocations([]);
    setLocationBalances([]);
    setFromStorageLocationId("");
    setToStorageLocationId("");
    setTransferQuantity("");
    setTransferNote("");
    setNewLocationName("");
    setTransferErrors({});
    setSubmittingTransfer(false);
    setAddingLocation(false);
    setQuantityText("");
    setExpiresOnText("");
    setNoteText("");
    setWasteReason(null);
    setStockoutReason(null);
    applySettingsDraft(emptyInventoryDetailSettingsDraft());
    setQuantityError(undefined);
    setSettingErrors({});
    setSavingSettings(false);
    setSubmittingOperation(false);
    setMessage(null);
    setMessageIsError(false);
    setLoading(Boolean(restaurant && id));
    // useFocusEffect owns loads so identity resets do not duplicate planning reads.
  }, [applySettingsDraft, id, restaurant?.id]);

  useEffect(() => {
    setOperation(initialOperation);
    setQuantityText("");
    setExpiresOnText("");
    setNoteText("");
    setWasteReason(null);
    setStockoutReason(null);
    setQuantityError(undefined);
  }, [initialOperation]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const hubLoadError = hubLoadErrorRestaurantId === restaurant?.id;
  const hubLoadState = resolveRestaurantScopedHubLoadState({
    restaurantId: restaurant?.id,
    loadedRestaurantId,
    loadError: hubLoadError
  });
  const hubReady = hubLoadState === "ready";
  const mutationAllowed = canManage && hubReady;
  const wasteMutationAllowed = canRecordWaste && hubReady;
  const canSubmitCurrentOperation = canManage || (canRecordWaste && operation === "waste");
  const transferAllowed = canTransfer && hubReady;
  const actionsEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canManage,
    hubReady,
    busy: submittingOperation || savingSettings || submittingTransfer || addingLocation
  });
  const operationActionsEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canSubmitCurrentOperation,
    hubReady,
    busy: submittingOperation || savingSettings || submittingTransfer || addingLocation
  });
  const transferEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canTransfer,
    hubReady,
    busy: submittingTransfer || addingLocation
  });
  const visibleOutlook = hubReady ? outlook : null;
  const visibleQueue = hubReady ? queueEntries : [];
  const item = visibleOutlook?.item ?? null;
  const balanceView =
    item &&
    reconcileLocationBalancesForDisplay({
      onHandQuantity: item.current_quantity,
      balances: locationBalances.map((balance) => {
        const location = storageLocations.find((entry) => entry.id === balance.storage_location_id);
        return {
          storageLocationId: balance.storage_location_id,
          name: location?.name ?? balance.storage_location_id,
          quantity: balance.quantity
        };
      })
    });
  const prediction = visibleOutlook?.prediction ?? null;
  const localizedPrediction =
    item && prediction ? localizeInventoryPrediction(t, formatNumber, item, prediction) : null;
  const status = prediction?.projectedStatus ?? null;
  const canonicalReady = item ? isCanonicalUnitReady(item) : false;
  const canonicalUnit = canonicalReady ? item!.canonical_unit! : null;
  const verifiedConversion = resolveVerifiedCanonicalConversion(item);

  const operationOptions = useMemo<readonly SegmentOption<InventoryOperatorAction>[]>(
    () => [
      {
        value: "receipt",
        label: t("inventory.ops.action.receive"),
        accessibilityLabel: t("inventory.ops.action.receiveAccessibility")
      },
      {
        value: "waste",
        label: t("inventory.ops.action.waste"),
        accessibilityLabel: t("inventory.ops.action.wasteAccessibility")
      },
      {
        value: "stockout",
        label: t("inventory.ops.action.stockout"),
        accessibilityLabel: t("inventory.ops.action.stockoutAccessibility")
      }
    ],
    [t]
  );

  const wasteReasonOptions = useMemo<readonly SegmentOption<WasteReasonCode>[]>(
    () =>
      WASTE_REASON_CODES.map((code) => ({
        value: code,
        label: t(wasteReasonMessageKey(code)),
        accessibilityLabel: t("inventory.ops.wasteReason.optionAccessibility", {
          reason: t(wasteReasonMessageKey(code))
        })
      })),
    [t]
  );

  const stockoutReasonOptions = useMemo<readonly SegmentOption<StockoutReasonCode>[]>(
    () =>
      STOCKOUT_REASON_CODES.map((code) => ({
        value: code,
        label: t(stockoutReasonMessageKey(code)),
        accessibilityLabel: t("inventory.ops.stockoutReason.optionAccessibility", {
          reason: t(stockoutReasonMessageKey(code))
        })
      })),
    [t]
  );

  async function submitTransfer() {
    if (!restaurant || !item || !transferEditable) {
      setMessage(t("inventory.detail.viewOnlyInventory"));
      setMessageIsError(true);
      return;
    }
    const quantityError =
      !transferQuantity.trim()
        ? t("inventory.detail.fieldRequired", { field: t("inventory.detail.transferQuantity", { unit: item.unit }) })
        : validateTransferQuantity(transferQuantity, parseNumber, formatNumber, t);
    const nextErrors: TransferFieldErrors = {
      transferQuantity: quantityError,
      transferFrom: !fromStorageLocationId
        ? t("inventory.detail.fieldRequired", { field: t("inventory.detail.transferFrom") })
        : undefined,
      transferTo: !toStorageLocationId
        ? t("inventory.detail.fieldRequired", { field: t("inventory.detail.transferTo") })
        : undefined,
      transferNote:
        transferNote.trim().length > 240 ? t("inventory.detail.transferNoteTooLong") : undefined
    };
    if (
      nextErrors.transferQuantity ||
      nextErrors.transferFrom ||
      nextErrors.transferTo ||
      nextErrors.transferNote
    ) {
      setTransferErrors(nextErrors);
      setMessage(t("inventory.detail.reviewTransfer"));
      setMessageIsError(true);
      return;
    }
    const restaurantId = restaurant.id;
    setTransferErrors({});
    setSubmittingTransfer(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      await transferInventory(
        restaurantId,
        item.id,
        fromStorageLocationId,
        toStorageLocationId,
        parseNumber(transferQuantity) ?? 0,
        transferNote.trim() || null
      );
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setTransferQuantity("");
      setTransferNote("");
      await load();
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(t("inventory.detail.transferRecorded"));
      setMessageIsError(false);
    } catch {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(t("inventory.detail.transferError"));
      setMessageIsError(true);
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSubmittingTransfer(false);
    }
  }

  async function addLocation() {
    if (!restaurant || !canManageLocations || !hubReady) {
      setMessage(t("inventory.detail.viewOnlyInventory"));
      setMessageIsError(true);
      return;
    }
    const name = newLocationName.trim();
    if (!name) {
      setTransferErrors((current) => ({
        ...current,
        newLocation: t("inventory.detail.fieldRequired", { field: t("inventory.detail.newLocation") })
      }));
      setMessage(t("inventory.detail.reviewTransfer"));
      setMessageIsError(true);
      return;
    }
    const restaurantId = restaurant.id;
    setAddingLocation(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      const created = await createStorageLocation(restaurantId, name);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setNewLocationName("");
      setTransferErrors((current) => ({ ...current, newLocation: undefined }));
      await load();
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setToStorageLocationId(created.id);
      setMessage(t("inventory.detail.locationAdded"));
      setMessageIsError(false);
    } catch {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(t("inventory.detail.locationError"));
      setMessageIsError(true);
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setAddingLocation(false);
    }
  }

  function goBackToInventory() {

    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/inventory");
  }

  async function submitOperation() {
    if (!restaurant || !item) return;
    if (!operationActionsEditable || (!canManage && operation !== "waste")) {
      setMessage(t("inventory.detail.viewOnlyInventory"));
      setMessageIsError(true);
      return;
    }
    if (!isCanonicalUnitReady(item)) {
      setMessage(t("inventory.ops.unverified.body"));
      setMessageIsError(true);
      return;
    }

    const quantity = operation === "stockout" ? 0 : parseNumber(quantityText);
    const nextQuantityError =
      operation === "stockout"
        ? undefined
        : validateOperationQuantity(quantityText, parseNumber, formatNumber, t);
    if (nextQuantityError || quantity === null) {
      setQuantityError(nextQuantityError ?? t("inventory.ops.quantityInvalid"));
      setMessage(t("inventory.ops.reviewQuantity"));
      setMessageIsError(true);
      return;
    }
    if (operation === "waste" && !wasteReason) {
      setMessage(t("inventory.ops.wasteReason.required"));
      setMessageIsError(true);
      return;
    }
    if (operation === "stockout" && !stockoutReason) {
      setMessage(t("inventory.ops.stockoutReason.required"));
      setMessageIsError(true);
      return;
    }
    if (
      operation === "stockout" &&
      stockoutReason === "other" &&
      !noteText.trim()
    ) {
      setMessage(t("inventory.ops.stockoutReason.otherNoteRequired"));
      setMessageIsError(true);
      return;
    }

    const conversion = item.canonical_quantity_per_unit;
    if (
      operation === "waste" &&
      typeof conversion === "number" &&
      Number.isFinite(conversion) &&
      conversion > 0 &&
      quantity !== null
    ) {
      // Tip ops collect purchase/native units; convert to canonical before the
      // hosted-projection mirror so native_event_quantity matches the ledger path.
      const onHandCheck = checkDecreasingInventoryFitsOnHand({
        currentNativeQuantity: item.current_quantity,
        canonicalQuantityPerUnit: conversion,
        decreaseCanonicalQuantity: quantity * conversion
      });
      if (!onHandCheck.ok && onHandCheck.reason === "insufficient_on_hand") {
        const availablePurchase =
          (onHandCheck.availableCanonicalQuantity ?? 0) / conversion;
        setQuantityError(
          t("inventory.ops.quantityExceedsOnHand", {
            available: formatNumber(availablePurchase, { maximumFractionDigits: 2 }),
            unit: item.unit
          })
        );
        setMessage(
          t("inventory.ops.insufficientOnHand", {
            available: formatNumber(availablePurchase, { maximumFractionDigits: 2 }),
            unit: item.unit
          })
        );
        setMessageIsError(true);
        return;
      }
    }
    if (
      operation === "receipt" &&
      typeof conversion === "number" &&
      Number.isFinite(conversion) &&
      conversion > 0 &&
      quantity !== null
    ) {
      // Tip ops collect purchase/native units; convert to canonical before the
      // hosted-projection mirror so native_event_quantity matches the ledger path.
      const onHandCheck = checkIncreasingInventoryFitsOnHand({
        currentNativeQuantity: item.current_quantity,
        canonicalQuantityPerUnit: conversion,
        increaseCanonicalQuantity: quantity * conversion
      });
      if (!onHandCheck.ok && onHandCheck.reason === "exceeds_on_hand_ceiling") {
        const remainingPurchase =
          (onHandCheck.remainingCanonicalCapacity ?? 0) / conversion;
        setQuantityError(
          t("inventory.ops.quantityExceedsOnHandCeiling", {
            remaining: formatNumber(remainingPurchase, { maximumFractionDigits: 2 }),
            unit: item.unit
          })
        );
        setMessage(
          t("inventory.ops.exceedsOnHandCeiling", {
            remaining: formatNumber(remainingPurchase, { maximumFractionDigits: 2 }),
            unit: item.unit
          })
        );
        setMessageIsError(true);
        return;
      }
    }

    const restaurantId = restaurant.id;
    setQuantityError(undefined);
    setSubmittingOperation(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      await queueInventoryPurchaseUnitOperation({
        restaurantId,
        inventoryItemId: item.id,
        eventType: operation,
        purchaseQuantity: quantity,
        item,
        effectiveAt: new Date().toISOString(),
        reasonCode:
          operation === "waste"
            ? wasteReason ?? undefined
            : operation === "stockout"
              ? stockoutReason ?? undefined
              : undefined,
        note: noteText.trim() || undefined,
        expiresOn: operation === "receipt" ? expiresOnText.trim() || undefined : undefined,
        storageLocationId:
          (operation === "waste" || operation === "receipt") && operationStorageLocationId
            ? operationStorageLocationId
            : undefined
      });
      if (activeRestaurantIdRef.current !== restaurantId) return;

      const flushSummary = await flushQueuedInventoryEvents(restaurantId);
      if (activeRestaurantIdRef.current !== restaurantId) return;

      const nextQueue = await fetchQueuedInventoryEvents(restaurantId);
      if (activeRestaurantIdRef.current !== restaurantId) return;

      await load();
      if (activeRestaurantIdRef.current !== restaurantId) return;

      setQuantityText(operation === "stockout" ? "0" : "");
      setExpiresOnText("");
      setNoteText("");
      setWasteReason(null);
      setStockoutReason(null);
      setMessage(describeFlushResult(flushSummary, nextQueue, t));
      setMessageIsError(flushSummary.conflicted > 0 || flushSummary.rejected > 0);
    } catch (submitError) {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(
        submitError instanceof Error && submitError.message.trim()
          ? submitError.message.slice(0, 220)
          : t("inventory.ops.submitError")
      );
      setMessageIsError(true);
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSubmittingOperation(false);
    }
  }

  async function saveSettings() {
    if (!restaurant || !item) return;
    if (!actionsEditable) {
      setMessage(t("inventory.detail.viewOnlyInventory"));
      setMessageIsError(true);
      return;
    }

    const nextSettingErrors: InventorySettingErrors = {
      parLevel: validateInventoryNumber(
        parLevel,
        t("inventory.detail.field.parLevel"),
        parseNumber,
        formatNumber,
        t
      ),
      reorderThreshold: validateInventoryNumber(
        reorderThreshold,
        t("inventory.detail.field.reorderThreshold"),
        parseNumber,
        formatNumber,
        t
      ),
leadTimeDays: validateLeadTimeDays(leadTimeDays, parseNumber, t),
      minimumOrderQuantity: validateInventoryNumber(
        minimumOrderQuantity,
        t("inventory.detail.field.minimumOrderQuantity"),
        parseNumber,
        formatNumber,
        t
      ),
      shelfLifeDays: validateShelfLifeDays(shelfLifeDays, parseNumber, t),
      safetyStock: validateInventoryNumber(
        safetyStock,
        t("inventory.detail.field.safetyStock"),
        parseNumber,
        formatNumber,
        t
      )
    };
    if (Object.values(nextSettingErrors).some(Boolean)) {
      setSettingErrors(nextSettingErrors);
      setMessage(t("inventory.detail.reviewFields"));
      setMessageIsError(true);
      return;
    }

    const restaurantId = restaurant.id;
    setSettingErrors({});
    setSavingSettings(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      await updateInventoryItem(restaurantId, item.id, {
        par_level: parseNumber(parLevel) ?? 0,
        reorder_threshold: parseNumber(reorderThreshold) ?? 0,
lead_time_days: Math.floor(parseNumber(leadTimeDays) ?? 0),
        minimum_order_quantity: parseNumber(minimumOrderQuantity) ?? 0,
        shelf_life_days: Math.floor(parseNumber(shelfLifeDays) ?? 0),
        safety_stock: parseNumber(safetyStock) ?? 0
      });
      if (activeRestaurantIdRef.current !== restaurantId) return;
      await load();
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(t("inventory.detail.settingsUpdated"));
    } catch {
      if (activeRestaurantIdRef.current === restaurantId) {
        setMessage(t("inventory.detail.settingsSaveError"));
        setMessageIsError(true);
      }
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSavingSettings(false);
    }
  }

  async function addToOrder() {
    if (!restaurant || !item) return;
    if (!actionsEditable) {
      setMessage(t("inventory.detail.viewOnlyOrdering"));
      setMessageIsError(true);
      return;
    }
    const restaurantId = restaurant.id;
    setSavingSettings(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      await addInventoryItemToOrder(restaurantId, item.id);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setMessage(t("inventory.detail.added"));
    } catch (error) {
      if (activeRestaurantIdRef.current === restaurantId) {
        if (isPilotReadinessBlockedError(error)) {
          setMessage(t("inventory.detail.readinessBlocked"));
        } else if (isPilotReadinessUnavailableError(error)) {
          setMessage(t("inventory.detail.readinessUnavailable"));
        } else {
          setMessage(t("inventory.detail.addError"));
        }
        setMessageIsError(true);
      }
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSavingSettings(false);
    }
  }

  const busy = submittingOperation || savingSettings || submittingTransfer || addingLocation;
  // MISE-005WR: pin Inventory detail subtitle item.supplier_name to ASCII C.
  // Soft-null / Unicode-padded supplier names fall through to
  // inventory.detail.supplierName.none without inventing clean supplier
  // identity from NBSP/em-space padding, and without letting Unicode-only
  // space or empty string render a blank-looking supplier before the
  // category separator. Leave Orders review recommendation.supplier_name
  // (tip-owned #1988), SupplierDraftCard order.supplier_name (#1050), Orders
  // detail title (#1016), miseDomain draft-order (#1034), daily-report
  // supplier.supplierName, Settings suppliers entry.supplierName, Inventory
  // detail title item.item_name (tip-owned #1989), Inventory detail category,
  // and this screen's add-action a11y item.item_name interpolation alone.
  const inventoryDetailDisplaySupplierName = item
    ? normalizeInventoryDetailSupplierName(item.supplier_name) ||
      t("inventory.detail.supplierName.none")
    : null;

  return (
    <Screen
      title={
        // MISE-005VI: pin Inventory detail Screen title item_name display
        // fallback to ASCII C. Soft-null / Unicode-padded item names fall
        // through to inventory.detail.title without inventing clean item
        // identity via Unicode `.trim()`, and without letting non-nullish
        // Unicode-only space or empty string bypass that fallback through the
        // prior `??` row. Soft-seq of #1052 now owns Inventory detail
        // subtitle supplier_name on this tip. Leave Inventory hub row
        // item.item_name (tip-owned), waste itemName (#candidate),
        // Settings/Gmail sender_email (#candidate), Orders gmail
        // fallbackSender (#candidate), Orders detail title supplier_name
        // (#1016), Home StatusNotice approval title (tip-owned),
        // setup.fallback.* (#1012), and this screen's add-action a11y
        // item.item_name interpolation alone.
        normalizeInventoryDetailItemName(item?.item_name) ||
        t("inventory.detail.title")
      }
      subtitle={
        item
          ? `${inventoryDetailDisplaySupplierName} · ${item.category}`
          : t("inventory.detail.subtitle")
      }
      loading={loading}
      keyboardAware
      action={
        <ActionIcon accessibilityLabel={t("inventory.detail.back")} onPress={goBackToInventory}>
          <ArrowLeft size={icon.emphasis} color={colors.accentDark} strokeWidth={iconStroke} />
        </ActionIcon>
      }
    >
      {hubLoadError ? (
        <RetryNotice
          title={t("inventory.retry.title")}
          message={t("inventory.detail.loadError")}
          onRetry={() => {
            if (loading || inFlightLoadRequestIdRef.current != null) return;
            void load();
          }}
          retryLabel={t("common.retry")}
          accessibilityLabel={t("inventory.retry.accessibility")}
        />
      ) : null}

      {item && status && prediction && localizedPrediction ? (
        <View style={styles.stack}>
          <OperationalHero
            eyebrow={t("inventory.detail.intelligence")}
            title={localizedPrediction.coverage}
            body={localizedPrediction.recommendation}
            meta={localizedPrediction.status}
            tone={
              status === "Good"
                ? "leaf"
                : status === "Watch"
                  ? "caution"
                  : status === "Low"
                    ? "warning"
                    : "danger"
            }
            icon={<PackageCheck size={icon.emphasis} color={inventoryStatusColors[status]} strokeWidth={iconStroke} />}
            stats={[
              {
                label: t("inventory.detail.projected"),
                value: `${formatNumber(prediction.projectedQuantity, { maximumFractionDigits: 1 })} ${item.unit}`,
                tone:
                  status === "Good"
                    ? "leaf"
                    : status === "Watch"
                      ? "caution"
                      : status === "Low"
                        ? "warning"
                        : "danger"
              },
              {
                label: t("inventory.detail.lastCount"),
                value: `${formatNumber(item.current_quantity, { maximumFractionDigits: 1 })} ${item.unit}`,
                tone: "neutral"
              },
              {
                label: t("inventory.detail.posUsed"),
                value: `${formatNumber(prediction.todayDepletion, { maximumFractionDigits: 1 })} ${item.unit}`,
                tone: "neutral"
              }
            ]}
          />

          {!canManage ? (
            <StatusNotice
              title={
                canRecordWaste
                  ? t("inventory.detail.limitedAccess.title")
                  : t("inventory.detail.viewOnly.title")
              }
              message={
                canRecordWaste
                  ? t("inventory.detail.limitedAccess.body")
                  : t("inventory.detail.viewOnly.body")
              }
            />
          ) : null}

          {message ? (
            <Text
              style={[styles.message, messageIsError && styles.error]}
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          ) : null}

          <Card>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, styles.flushTitle]}>{t("inventory.detail.stockEvidence")}</Text>
              <Badge label={localizedPrediction.status} tone={statusTone(status)} />
            </View>
            <View style={styles.countRail}>
              <View style={styles.countBlock}>
                <Text style={styles.countLabel}>{t("inventory.detail.lastCount")}</Text>
                <Text style={styles.countValue}>
                  {formatNumber(item.current_quantity, { maximumFractionDigits: 1 })} {item.unit}
                </Text>
              </View>
              <View style={styles.countBlock}>
                <Text style={styles.countLabel}>{t("inventory.detail.posDepleted")}</Text>
                <Text style={[styles.countValue, prediction.todayDepletion > 0 && styles.depletionValue]}>
                  {prediction.todayDepletion > 0 ? "-" : ""}
                  {formatNumber(prediction.todayDepletion, { maximumFractionDigits: 1 })} {item.unit}
                </Text>
              </View>
            </View>
            {prediction.todayDepletion > 0 ? (
              <View style={styles.depletionRow}>
                <ArrowDownRight size={icon.inline} color={colors.accentDark} strokeWidth={iconStroke} />
                <Text style={styles.depletionText}>{localizedPrediction.depletion}</Text>
              </View>
            ) : null}
            <View style={styles.coverageBox}>
              <Text style={styles.kicker}>{t("inventory.detail.predictedCoverage")}</Text>
              <Text style={styles.coverage}>{localizedPrediction.coverage}</Text>
              <Text style={styles.copy}>
                {localizedPrediction.basis}. {localizedPrediction.confidence}
              </Text>
            </View>
          </Card>

          {transferAllowed ? (
            <Card>
              <Text style={styles.cardTitle}>{t("inventory.detail.transfer")}</Text>
              <Text style={styles.copy}>{t("inventory.detail.transferHelp")}</Text>
              {balanceView && balanceView.balances.length > 0 ? (
                <View style={styles.balanceList}>
                  <Text style={styles.kicker}>{t("inventory.detail.transferBalances")}</Text>
                  {balanceView.balances.map((balance) => (
                    <Text key={balance.storageLocationId} style={styles.copy}>
                      {balance.name}:{" "}
                      {formatNumber(balance.quantity, { maximumFractionDigits: 1 })} {item.unit}
                    </Text>
                  ))}
                  {balanceView.unallocatedQuantity > 0 ? (
                    <Text style={styles.copy}>
                      {t("inventory.detail.transferUnallocated", {
                        quantity: formatNumber(balanceView.unallocatedQuantity, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              <Text style={styles.label}>{t("inventory.detail.transferFrom")}</Text>
              <FilterRow
                accessibilityLabel={t("inventory.detail.locationChooser")}
                options={storageLocations.map((location) => ({
                  value: location.id,
                  label: location.name
                }))}
                value={fromStorageLocationId}
                onValueChange={(value) => {
                  setFromStorageLocationId(value);
                  setTransferErrors((current) => ({ ...current, transferFrom: undefined }));
                }}
              />
              {transferErrors.transferFrom ? (
                <Text style={styles.fieldError}>{transferErrors.transferFrom}</Text>
              ) : null}
              <Text style={styles.label}>{t("inventory.detail.transferTo")}</Text>
              <FilterRow
                accessibilityLabel={t("inventory.detail.locationChooser")}
                options={storageLocations
                  .filter((location) => location.id !== fromStorageLocationId)
                  .map((location) => ({
                    value: location.id,
                    label: location.name
                  }))}
                value={toStorageLocationId}
                onValueChange={(value) => {
                  setToStorageLocationId(value);
                  setTransferErrors((current) => ({ ...current, transferTo: undefined }));
                }}
              />
              {transferErrors.transferTo ? (
                <Text style={styles.fieldError}>{transferErrors.transferTo}</Text>
              ) : null}
              <Text style={styles.label}>
                {t("inventory.detail.transferQuantity", { unit: item.unit })}
              </Text>
              <TextInput
                accessibilityLabel={t("inventory.detail.transferQuantity", { unit: item.unit })}
                value={transferQuantity}
                onChangeText={(value) => {
                  setTransferQuantity(value);
                  setTransferErrors((current) => ({ ...current, transferQuantity: undefined }));
                }}
                editable={transferEditable}
                keyboardType="decimal-pad"
                style={[styles.input, transferErrors.transferQuantity && styles.inputError]}
              />
              {transferErrors.transferQuantity ? (
                <Text style={styles.fieldError}>{transferErrors.transferQuantity}</Text>
              ) : null}
              <Text style={styles.label}>{t("inventory.detail.transferNote")}</Text>
              <TextInput
                accessibilityLabel={t("inventory.detail.transferNote")}
                value={transferNote}
                onChangeText={(value) => {
                  setTransferNote(value);
                  setTransferErrors((current) => ({ ...current, transferNote: undefined }));
                }}
                editable={transferEditable}
                multiline
                style={[styles.input, styles.noteInput, transferErrors.transferNote && styles.inputError]}
              />
              {transferErrors.transferNote ? (
                <Text style={styles.fieldError}>{transferErrors.transferNote}</Text>
              ) : null}
              <Button
                title={
                  submittingTransfer
                    ? t("inventory.detail.transferring")
                    : t("inventory.detail.transferAction")
                }
                onPress={() => void submitTransfer()}
                disabled={!transferEditable || !canonicalReady}
                fullWidth
                style={styles.addButton}
              />
              {canManageLocations ? (
                <View style={styles.locationCreate}>
                  <Text style={styles.label}>{t("inventory.detail.newLocation")}</Text>
                  <TextInput
                    accessibilityLabel={t("inventory.detail.newLocation")}
                    value={newLocationName}
                    onChangeText={(value) => {
                      setNewLocationName(value);
                      setTransferErrors((current) => ({ ...current, newLocation: undefined }));
                    }}
                    editable={!addingLocation}
                    style={[styles.input, transferErrors.newLocation && styles.inputError]}
                  />
                  {transferErrors.newLocation ? (
                    <Text style={styles.fieldError}>{transferErrors.newLocation}</Text>
                  ) : null}
                  <Button
                    title={
                      addingLocation
                        ? t("inventory.detail.addingLocation")
                        : t("inventory.detail.addLocation")
                    }
                    variant="secondary"
                    onPress={() => void addLocation()}
                    disabled={addingLocation || !hubReady}
                    fullWidth
                  />
                </View>
              ) : null}
            </Card>
          ) : null}

          <Card>
            <Text style={styles.cardTitle}>{t("inventory.detail.recentUsage")}</Text>
            <View style={styles.factGrid}>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {formatNumber(prediction.averageDailyUsage, { maximumFractionDigits: 1 })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.perDay", { unit: item.unit })}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.daysCoverage === null
                    ? "—"
                    : formatNumber(prediction.daysCoverage, { maximumFractionDigits: 1 })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.daysCoverage")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.baselineDailyUsage === null
                    ? "—"
                    : t("inventory.detail.baselineDailyUsage.value", {
                        quantity: formatNumber(prediction.baselineDailyUsage, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.baselineDailyUsage")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.expectedNearTermUsage === null
                    ? "—"
                    : t("inventory.detail.expectedNearTermUsage.value", {
                        quantity: formatNumber(prediction.expectedNearTermUsage, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.expectedNearTermUsage")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.suggestedOrderQuantityFact === null
                    ? "—"
                    : t("inventory.detail.suggestedOrderQuantity.value", {
                        quantity: formatNumber(prediction.suggestedOrderQuantityFact, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.suggestedOrderQuantity")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.demandIntensityRatio === null
                    ? "—"
                    : t("inventory.detail.demandIntensity.value", {
                        ratio: formatNumber(prediction.demandIntensityRatio, {
                          maximumFractionDigits: 2
                        })
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.demandIntensity")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.mappedTodayUsage <= 0
                    ? "—"
                    : t("inventory.detail.mappedTodayUsage.value", {
                        quantity: formatNumber(prediction.mappedTodayUsage, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.mappedTodayUsage")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.historySampleDaysFact === null
                    ? "—"
                    : t("inventory.detail.historySampleDays.value", {
                        count: formatNumber(prediction.historySampleDaysFact, {
                          maximumFractionDigits: 0
                        })
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.historySampleDays")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.forecastConfidence === null
                    ? "—"
                    : t("inventory.detail.forecastConfidence.value", {
                        percent: formatNumber(prediction.forecastConfidence * 100, {
                          maximumFractionDigits: 0
                        })
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.forecastConfidence")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.wasteRiskProbability === null
                    ? "—"
                    : t("inventory.detail.wasteRiskProbability.value", {
                        percent: formatNumber(prediction.wasteRiskProbability * 100, {
                          maximumFractionDigits: 0
                        })
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.wasteRiskProbability")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.stockoutProbability === null
                    ? "—"
                    : t("inventory.detail.stockoutProbability.value", {
                        percent: formatNumber(prediction.stockoutProbability * 100, {
                          maximumFractionDigits: 0
                        })
                      })}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.stockoutProbability")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.projectedStockoutDate
                    ? formatDate(`${prediction.projectedStockoutDate}T12:00:00.000Z`, {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC"
                      })
                    : "—"}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.stockoutDate")}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={styles.factValue}>
                  {prediction.suggestedOrderByDate
                    ? formatDate(`${prediction.suggestedOrderByDate}T12:00:00.000Z`, {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC"
                      })
                    : "—"}
                </Text>
                <Text style={styles.factLabel}>{t("inventory.detail.orderByDate")}</Text>
              </View>
            </View>
            <View style={styles.recommendationBox}>
              <Text style={styles.kicker}>{t("inventory.detail.recommendation")}</Text>
              <Text style={styles.recommendation}>{localizedPrediction.recommendation}</Text>
              <Text style={styles.copy}>{localizedPrediction.whyItMatters}</Text>
              {prediction.baselineDailyUsage !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.baselineDailyUsage.explanation", {
                    quantity: formatNumber(prediction.baselineDailyUsage, {
                      maximumFractionDigits: 1
                    }),
                    unit: item.unit
                  })}
                </Text>
              ) : null}
              {prediction.expectedNearTermUsage !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.expectedNearTermUsage.explanation", {
                    quantity: formatNumber(prediction.expectedNearTermUsage, {
                      maximumFractionDigits: 1
                    }),
                    unit: item.unit
                  })}
                </Text>
              ) : null}
              {prediction.suggestedOrderQuantityFact !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.suggestedOrderQuantity.explanation", {
                    quantity: formatNumber(prediction.suggestedOrderQuantityFact, {
                      maximumFractionDigits: 1
                    }),
                    unit: item.unit
                  })}
                </Text>
              ) : null}
              {prediction.demandIntensityRatio !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.demandIntensity.explanation", {
                    ratio: formatNumber(prediction.demandIntensityRatio, {
                      maximumFractionDigits: 2
                    })
                  })}
                </Text>
              ) : null}
              {prediction.mappedTodayUsage > 0 ? (
                <Text style={styles.copy}>
                  {prediction.mappedTodayUsage > prediction.todayDepletion
                    ? t("inventory.detail.mappedTodayUsage.explanationAbsorbed", {
                        quantity: formatNumber(prediction.mappedTodayUsage, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })
                    : t("inventory.detail.mappedTodayUsage.explanation", {
                        quantity: formatNumber(prediction.mappedTodayUsage, {
                          maximumFractionDigits: 1
                        }),
                        unit: item.unit
                      })}
                </Text>
              ) : null}
              {prediction.historySampleDaysFact !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.historySampleDays.explanation", {
                    count: formatNumber(prediction.historySampleDaysFact, {
                      maximumFractionDigits: 0
                    })
                  })}
                </Text>
              ) : null}
              {prediction.forecastConfidence !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.forecastConfidence.explanation", {
                    percent: formatNumber(prediction.forecastConfidence * 100, {
                      maximumFractionDigits: 0
                    })
                  })}
                </Text>
              ) : null}
              {prediction.wasteRiskProbability !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.wasteRiskProbability.explanation", {
                    percent: formatNumber(prediction.wasteRiskProbability * 100, {
                      maximumFractionDigits: 0
                    })
                  })}
                </Text>
              ) : null}
              {prediction.stockoutProbability !== null ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.stockoutProbability.explanation", {
                    percent: formatNumber(prediction.stockoutProbability * 100, {
                      maximumFractionDigits: 0
                    })
                  })}
                </Text>
              ) : null}
              {prediction.projectedStockoutDate ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.stockoutDate.explanation", {
                    date: formatDate(`${prediction.projectedStockoutDate}T12:00:00.000Z`, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC"
                    })
                  })}
                </Text>
              ) : null}
              {prediction.suggestedOrderByDate ? (
                <Text style={styles.copy}>
                  {t("inventory.detail.orderByDate.explanation", {
                    date: formatDate(`${prediction.suggestedOrderByDate}T12:00:00.000Z`, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC"
                    })
                  })}
                </Text>
              ) : null}
            </View>
            {mutationAllowed ? (
              <Button
                title={t("inventory.detail.addToOrder")}
                accessibilityLabel={t("inventory.detail.addAccessibility", { item: item.item_name })}
                variant="secondary"
                icon={<ClipboardList size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
                onPress={() => void addToOrder()}
                disabled={!actionsEditable || busy}
                fullWidth
                style={styles.addButton}
              />
            ) : null}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>{t("inventory.ops.countSession.title")}</Text>
            <Text style={styles.opsBody}>{t("inventory.ops.countSession.body")}</Text>
            {mutationAllowed ? (
              <Button
                title={t("inventory.ops.countSession.cta")}
                accessibilityLabel={t("inventory.ops.countSession.ctaAccessibility")}
                accessibilityHint={t("inventory.ops.countSession.ctaHint")}
                variant="secondary"
                icon={<ClipboardList size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
                onPress={() => router.push("/inventory/count")}
                disabled={!actionsEditable || busy}
                fullWidth
                style={styles.saveButton}
              />
            ) : null}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>
              {staffWasteOnly ? t("inventory.ops.wasteTitle") : t("inventory.ops.title")}
            </Text>
            <Text style={styles.opsBody}>
              {staffWasteOnly ? t("inventory.ops.wasteBody") : t("inventory.ops.body")}
            </Text>
            {!canonicalReady ? (
              <StatusNotice
                tone="warning"
                title={t("inventory.ops.unverified.title")}
                message={t("inventory.ops.unverified.body")}
              />
            ) : (
              <>
                <Text style={styles.canonicalMeta}>
                  {verifiedConversion
                    ? t("inventory.ops.canonicalConversion", {
                        purchaseUnit: verifiedConversion.purchaseUnit,
                        quantity: formatNumber(verifiedConversion.quantityPerUnit, {
                          maximumFractionDigits: 6,
                          useGrouping: false
                        }),
                        unit: t(
                          `inventory.ops.unit.${verifiedConversion.canonicalUnit}` as "inventory.ops.unit.g"
                        )
                      })
                    : t("inventory.ops.canonicalUnit", {
                        unit: t(`inventory.ops.unit.${canonicalUnit}` as "inventory.ops.unit.g")
                      })}
                </Text>
                {mutationAllowed || wasteMutationAllowed ? (
                  <>
                    {mutationAllowed ? (
                      <FilterRow
                        accessibilityLabel={t("inventory.ops.action.accessibility")}
                        options={operationOptions}
                        value={operation}
                        onValueChange={(value) => {
                          setOperation(value);
                          setQuantityError(undefined);
                          setMessage(null);
                          setMessageIsError(false);
                          setExpiresOnText("");
                          if (value === "stockout") setQuantityText("0");
                          if (value !== "waste") setWasteReason(null);
                          if (value !== "stockout") setStockoutReason(null);
                        }}
                      />
                    ) : null}
                    {operation === "stockout" && mutationAllowed ? (
                      <StatusNotice
                        tone="caution"
                        title={t("inventory.ops.stockoutNotice.title")}
                        message={t("inventory.ops.stockoutNotice.body")}
                      />
                    ) : (
                      <Field
                        label={t("inventory.ops.quantity", {
                          unit: item.unit
                        })}
                        value={quantityText}
                        onChangeText={(value) => {
                          setQuantityText(value);
                          setQuantityError(undefined);
                        }}
                        editable={operationActionsEditable && !busy}
                        error={quantityError}
                      />
                    )}
                    {operation === "receipt" && mutationAllowed ? (
                      <Field
                        label={t("inventory.ops.expiresOn")}
                        value={expiresOnText}
                        onChangeText={setExpiresOnText}
                        editable={operationActionsEditable && !busy}
                        keyboardType="numbers-and-punctuation"
                        placeholder={t("inventory.ops.expiresOnPlaceholder")}
                      />
                    ) : null}
                    {(operation === "waste" || (operation === "receipt" && mutationAllowed)) &&
                    storageLocations.length > 0 ? (
                      <View style={styles.opsStation}>
                        <Text style={styles.label}>
                          {operation === "waste"
                            ? t("inventory.ops.wasteStation")
                            : t("inventory.ops.receiveStation")}
                        </Text>
                        <Text style={styles.copy}>
                          {operation === "waste"
                            ? t("inventory.ops.wasteStationHelp")
                            : t("inventory.ops.receiveStationHelp")}
                        </Text>
                        <FilterRow
                          accessibilityLabel={
                            operation === "waste"
                              ? t("inventory.ops.wasteStation")
                              : t("inventory.ops.receiveStation")
                          }
                          options={storageLocations.map((location) => ({
                            value: location.id,
                            label: location.name
                          }))}
                          value={operationStorageLocationId}
                          onValueChange={setOperationStorageLocationId}
                        />
                      </View>
                    ) : null}
                    {operation === "waste" ? (
                      <>
                        <Text style={styles.opsBody}>{t("inventory.ops.wasteReason.label")}</Text>
                        <FilterRow
                          accessibilityLabel={t("inventory.ops.wasteReason.accessibility")}
                          options={wasteReasonOptions}
                          value={(wasteReason ?? ("_unset" as WasteReasonCode))}
                          onValueChange={(value) => {
                            setWasteReason(value);
                            setMessage(null);
                            setMessageIsError(false);
                          }}
                        />
                        {!wasteReason ? (
                          <Text style={styles.copy}>{t("inventory.ops.wasteReason.hint")}</Text>
                        ) : null}
                      </>
                    ) : null}
                    {operation === "stockout" && mutationAllowed ? (
                      <>
                        <Text style={styles.opsBody}>{t("inventory.ops.stockoutReason.label")}</Text>
                        <FilterRow
                          accessibilityLabel={t("inventory.ops.stockoutReason.accessibility")}
                          options={stockoutReasonOptions}
                          value={(stockoutReason ?? ("_unset" as StockoutReasonCode))}
                          onValueChange={(value) => {
                            setStockoutReason(value);
                            setMessage(null);
                            setMessageIsError(false);
                          }}
                        />
                        {!stockoutReason ? (
                          <Text style={styles.copy}>{t("inventory.ops.stockoutReason.hint")}</Text>
                        ) : stockoutReason === "other" ? (
                          <Text style={styles.copy}>
                            {t("inventory.ops.stockoutReason.otherNoteHint")}
                          </Text>
                        ) : null}
                      </>
                    ) : null}
                    <Field
                      label={t("inventory.ops.note")}
                      value={noteText}
                      onChangeText={setNoteText}
                      editable={operationActionsEditable && !busy}
                      keyboardType="default"
                    />
                    <Button
                      title={
                        submittingOperation
                          ? t("inventory.ops.submitting")
                          : staffWasteOnly
                            ? t("inventory.ops.submitWaste")
                            : t("inventory.ops.submit")
                      }
                      accessibilityHint={t("inventory.ops.submitHint")}
                      onPress={() => void submitOperation()}
                      disabled={!operationActionsEditable || busy}
                      fullWidth
                      style={styles.saveButton}
                    />
                  </>
                ) : null}
              </>
            )}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>{t("inventory.ops.queue.title")}</Text>
            {visibleQueue.length === 0 ? (
              <Text style={styles.copy}>{t("inventory.ops.queue.empty")}</Text>
            ) : (
              <View style={styles.queueList}>
                {visibleQueue.map((entry) => (
                  <QueueEvidenceRow key={entry.id} entry={entry} formatNumber={formatNumber} t={t} />
                ))}
              </View>
            )}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>
              {canManage ? t("inventory.detail.parSettings") : t("inventory.detail.countSettings")}
            </Text>
            <Field
              label={t("inventory.detail.parLevel", { unit: item.unit })}
              value={parLevel}
              onChangeText={(value) => {
                setParLevel(value);
                setSettingErrors((current) => ({ ...current, parLevel: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.parLevel}
            />
            <Field
              label={t("inventory.detail.reorderThreshold", { unit: item.unit })}
              value={reorderThreshold}
              onChangeText={(value) => {
                setReorderThreshold(value);
                setSettingErrors((current) => ({ ...current, reorderThreshold: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.reorderThreshold}
            />
            <Field
label={t("inventory.detail.leadTimeDays")}
              value={leadTimeDays}
              onChangeText={(value) => {
                setLeadTimeDays(value);
                setSettingErrors((current) => ({ ...current, leadTimeDays: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.leadTimeDays}
            />
            <Field
              label={t("inventory.detail.minimumOrderQuantity", { unit: item.unit })}
              value={minimumOrderQuantity}
              onChangeText={(value) => {
                setMinimumOrderQuantity(value);
                setSettingErrors((current) => ({ ...current, minimumOrderQuantity: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.minimumOrderQuantity}
            />
            <Field
              label={t("inventory.detail.shelfLifeDays")}
              value={shelfLifeDays}
              onChangeText={(value) => {
                setShelfLifeDays(value);
                setSettingErrors((current) => ({ ...current, shelfLifeDays: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.shelfLifeDays}
            />
            <Field
              label={t("inventory.detail.safetyStock", { unit: item.unit })}
              value={safetyStock}
              onChangeText={(value) => {
                setSafetyStock(value);
                setSettingErrors((current) => ({ ...current, safetyStock: undefined }));
              }}
              editable={actionsEditable && !busy}
              error={settingErrors.safetyStock}
            />
            {mutationAllowed ? (
              <Button
                title={savingSettings ? t("inventory.detail.saving") : t("inventory.detail.saveSettings")}
                icon={<Save size={icon.row} color={colors.surface} strokeWidth={iconStroke} />}
                onPress={() => void saveSettings()}
                disabled={!actionsEditable || busy}
                fullWidth
                style={styles.saveButton}
              />
            ) : null}
          </Card>
        </View>
      ) : (
        <Text style={[styles.message, messageIsError && styles.error]}>
          {message ?? t("inventory.detail.notFound")}
        </Text>
      )}
    </Screen>
  );
}

function QueueEvidenceRow({
  entry,
  formatNumber,
  t
}: {
  entry: InventoryOutboxEntry;
  formatNumber: ReturnType<typeof useLocale>["formatNumber"];
  t: ReturnType<typeof useLocale>["t"];
}) {
  const tone = queueTone(entry);
  const statusKey = queueStatusKey(entry);
  const statusLabel = t(`inventory.ops.queue.status.${statusKey}` as "inventory.ops.queue.status.pending");
  return (
    <View
      style={styles.queueRow}
      accessible
      accessibilityLabel={t("inventory.ops.queue.rowAccessibility", {
        action: t(`inventory.ops.event.${entry.event.eventType}` as "inventory.ops.event.count"),
        status: statusLabel,
        quantity: formatNumber(entry.event.quantity, { maximumFractionDigits: 2 })
      })}
    >
      <View style={styles.queueCopy}>
        <Text style={styles.queueTitle}>
          {t(`inventory.ops.event.${entry.event.eventType}` as "inventory.ops.event.count")} ·{" "}
          {formatNumber(entry.event.quantity, { maximumFractionDigits: 2 })}{" "}
          {t(`inventory.ops.unit.${entry.event.canonicalUnit}` as "inventory.ops.unit.g")}
        </Text>
        <Text style={styles.queueMeta}>
          {entry.resolutionReason
            ? t("inventory.ops.queue.reason", {
                reason: formatInventoryQueueReason(entry.resolutionReason, t)
              })
            : t("inventory.ops.queue.attempts", { count: formatNumber(entry.attemptCount) })}
        </Text>
      </View>
      <Badge label={statusLabel} tone={tone} />
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  editable,
  error,
  keyboardType = "decimal-pad",
  placeholder
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  editable: boolean;
  error?: string;
  keyboardType?: "decimal-pad" | "default" | "numbers-and-punctuation";
  placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        accessibilityState={{ disabled: !editable }}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={placeholder ? colors.faint : undefined}
        autoCapitalize={keyboardType === "numbers-and-punctuation" ? "none" : undefined}
        autoCorrect={keyboardType === "numbers-and-punctuation" ? false : undefined}
        selectTextOnFocus={keyboardType === "decimal-pad"}
        style={[styles.input, !editable && styles.inputReadOnly, error && styles.inputError]}
      />
      {error ? (
        <Text style={styles.fieldError} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

interface InventorySettingErrors {
  parLevel?: string;
  reorderThreshold?: string;
leadTimeDays?: string;
  minimumOrderQuantity?: string;
  shelfLifeDays?: string;
  safetyStock?: string;
}


type TransferFieldErrors = {
  transferQuantity?: string;
  transferFrom?: string;
  transferTo?: string;
  transferNote?: string;
  newLocation?: string;
};

function validateTransferQuantity(
  value: string,
  parseNumber: ReturnType<typeof useLocale>["parseNumber"],
  formatNumber: ReturnType<typeof useLocale>["formatNumber"],
  t: ReturnType<typeof useLocale>["t"]
) {
  const parsed = parseNumber(value);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return t("inventory.ops.quantityPositive", {
      maximum: formatNumber(operatingLimits.inventoryQuantity)
    });
  }
  if (parsed > operatingLimits.inventoryQuantity) {
    return t("inventory.ops.quantityPositive", {
      maximum: formatNumber(operatingLimits.inventoryQuantity)
    });
  }
  return undefined;
}

function isCanonicalUnitReady(item: InventoryItem) {
  return isOperatorPurchaseUnitReady(item);
}

function queueStatusKey(entry: InventoryOutboxEntry) {
  if (entry.status === "pending" && entry.resolutionReason === "network_retry") return "retryable";
  return entry.status;
}

function queueTone(
  entry: InventoryOutboxEntry
): "neutral" | "success" | "caution" | "warning" | "danger" {
  const key = queueStatusKey(entry);
  if (key === "accepted") return "success";
  if (key === "submitting") return "caution";
  if (key === "retryable" || key === "pending") return "warning";
  if (key === "conflict" || key === "rejected") return "danger";
  return "neutral";
}

function formatInventoryQueueReason(
  reason: string,
  t: ReturnType<typeof useLocale>["t"]
) {
  const key = inventoryEventReasonMessageKey(reason);
  return key ? t(key as MessageKey) : reason;
}

function describeFlushResult(
  summary: {
    considered: number;
    accepted: number;
    conflicted: number;
    rejected: number;
    deferred: number;
  },
  queueEntries: readonly InventoryOutboxEntry[],
  t: ReturnType<typeof useLocale>["t"]
) {
  if (summary.conflicted > 0) return t("inventory.ops.result.conflict");
  if (summary.rejected > 0) {
    const rejectedReasons = new Set(
      queueEntries
        .filter((entry) => entry.status === "rejected" && entry.resolutionReason)
        .map((entry) => entry.resolutionReason as string)
    );
    if (rejectedReasons.has("canonical_conversion_unverified")) {
      return t("inventory.ops.result.canonicalConversionUnverified");
    }
    if (rejectedReasons.has("future_dated_count") || rejectedReasons.has("future_dated_event")) {
      return t("inventory.ops.result.futureDated");
    }
    if (rejectedReasons.has("exceeds_on_hand_ceiling")) {
      return t("inventory.ops.result.exceedsOnHandCeiling");
    }
    if (rejectedReasons.has("insufficient_on_hand")) {
      return t("inventory.ops.result.insufficientOnHand");
    }
    return t("inventory.ops.result.rejected");
  }
  if (summary.deferred > 0) return t("inventory.ops.result.deferred");
  if (summary.accepted > 0) return t("inventory.ops.result.accepted");
  return t("inventory.ops.result.queued");
}

function validateOperationQuantity(
  value: string,
  parseNumber: ReturnType<typeof useLocale>["parseNumber"],
  formatNumber: ReturnType<typeof useLocale>["formatNumber"],
  t: ReturnType<typeof useLocale>["t"]
) {
  if (!value.trim()) {
    return t("inventory.detail.fieldRequired", { field: t("inventory.ops.quantityLabel") });
  }
  const parsed = parseNumber(value);
  if (parsed === null || !Number.isFinite(parsed)) return t("inventory.ops.quantityInvalid");
  if (parsed <= 0 || parsed > operatingLimits.inventoryQuantity) {
    return t("inventory.ops.quantityPositive", {
      maximum: formatNumber(operatingLimits.inventoryQuantity)
    });
  }
  return undefined;
}

function validateInventoryNumber(
  value: string,
  label: string,
  parseNumber: ReturnType<typeof useLocale>["parseNumber"],
  formatNumber: ReturnType<typeof useLocale>["formatNumber"],
  t: ReturnType<typeof useLocale>["t"]
) {
  if (!value.trim()) return t("inventory.detail.fieldRequired", { field: label });
  const parsed = parseNumber(value);
  if (parsed === null || parsed < 0 || parsed > operatingLimits.inventoryQuantity) {
    return t("inventory.detail.fieldRange", {
      field: label,
      maximum: formatNumber(operatingLimits.inventoryQuantity)
    });
  }
  return undefined;
}

function validateLeadTimeDays(
  value: string,
  parseNumber: ReturnType<typeof useLocale>["parseNumber"],
  t: ReturnType<typeof useLocale>["t"]
) {
  const label = t("inventory.detail.field.leadTimeDays");
  if (!value.trim()) return t("inventory.detail.fieldRequired", { field: label });
  const parsed = parseNumber(value);
  if (parsed === null || !Number.isFinite(parsed) || parsed < 0 || parsed > 365 || !Number.isInteger(parsed)) {
    return t("inventory.detail.leadTimeDaysRange");
  }
  return undefined;
}

function validateShelfLifeDays(
  value: string,
  parseNumber: ReturnType<typeof useLocale>["parseNumber"],
  t: ReturnType<typeof useLocale>["t"]
) {
  const label = t("inventory.detail.field.shelfLifeDays");
  if (!value.trim()) return t("inventory.detail.fieldRequired", { field: label });
  const parsed = parseNumber(value);
  if (
    parsed === null ||
    !Number.isFinite(parsed) ||
    parsed < 0 ||
    parsed > 3650 ||
    !Number.isInteger(parsed)
  ) {
    return t("inventory.detail.shelfLifeDaysRange");
  }
  return undefined;
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14
  },
  countRail: { flexDirection: "row", gap: 10, marginTop: 0 },
  countBlock: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12
  },
  countLabel: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  countValue: { color: colors.text, fontSize: 16, fontWeight: "700", marginTop: 6 },
  depletionValue: { color: colors.accentDark },
  depletionRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 14 },
  depletionText: { flex: 1, color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: "600" },
  coverageBox: { backgroundColor: colors.surfaceWarm, borderRadius: 14, padding: 14, marginTop: 16 },
  kicker: { color: colors.faint, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  coverage: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: "700", marginTop: 6 },
  copy: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 8 },
  opsBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    marginTop: -6,
    marginBottom: 14
  },
  canonicalMeta: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    marginBottom: 14
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "700", marginBottom: 14 },
  flushTitle: { marginBottom: 0 },
  factGrid: { flexDirection: "row", gap: 10 },
  fact: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    backgroundColor: colors.surface
  },
  factValue: { color: colors.text, fontSize: 22, fontWeight: "700" },
  factLabel: { color: colors.muted, fontSize: 13, fontWeight: "600", marginTop: 4 },
  recommendationBox: {
    borderRadius: 14,
    backgroundColor: colors.surfaceWarm,
    padding: 14,
    marginTop: 12
  },
  recommendation: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
    marginTop: 5
  },
  balanceList: {
    gap: 4,
    marginBottom: 8
  },
  opsStation: {
    gap: 8,
    marginBottom: 8
  },
  locationCreate: {
    gap: 8,
    marginTop: 12
  },
  noteInput: {
    minHeight: 72,
    textAlignVertical: "top"
  },
  addButton: { marginTop: 14 },
  field: { marginBottom: 14 },
  label: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 8 },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 18,
    fontWeight: "700"
  },
  inputReadOnly: { color: colors.muted, backgroundColor: colors.surfaceWarm },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 12, lineHeight: 17, marginTop: 5 },
  saveButton: { marginTop: 2 },
  queueList: { gap: 10 },
  queueRow: {
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  queueCopy: { flex: 1, minWidth: 0, gap: 3 },
  queueTitle: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: "800" },
  queueMeta: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  message: { color: colors.text, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  error: { color: colors.danger }
});
