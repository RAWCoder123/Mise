import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect } from "expo-router";
import { Mail, RotateCcw, Truck } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { RecommendationDecisionRow } from "../../components/RecommendationDecisionRow";
import { SupplierDraftCard } from "../../components/SupplierDraftCard";
import { ActionIcon } from "../../components/ui/ActionIcon";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { MotionView } from "../../components/ui/Motion";
import { Screen } from "../../components/ui/Screen";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { SectionSurface } from "../../components/ui/SectionSurface";
import { SegmentedControl, type SegmentOption } from "../../components/ui/SegmentedControl";
import { RetryNotice, StatusNotice, type StatusNoticeTone } from "../../components/ui/StatusNotice";
import { TrendLineChart } from "../../components/ui/TrendLineChart";
import { colors, conceptTypography, icon, iconStroke, radii, typography } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import {
  approvePurchaseRecommendation,
  dismissPurchaseRecommendation,
  fetchAdvisoryPurchaseDecisionPatterns,
  fetchEmailConnectionState,
  fetchLatestSupplierOrderDeliveryEvidence,
  fetchPilotReadiness,
  fetchPurchaseRecommendations,
  fetchPurchaseRecommendationAuthorities,
  fetchSupplierOrders,
  fetchSupplierSpendTrend,
  undoPurchaseRecommendationAction,
  type SupplierSpendTrend
} from "../../services/miseService";
import {
  isPurchaseAuthorityBlockedError,
  purchaseAuthorityBlockerMessageKey,
  type PurchaseAuthorityResult
} from "../../services/domain/purchaseAuthority";
import {
  isPilotReadinessBlockedError,
  isPilotReadinessUnavailableError
} from "../../services/domain/pilotReadiness";
import { normalizeOrdersHubNoticeItemName } from "../../services/domain/presentationOrdersHubNoticeItemNameIdentity";
import { normalizeOrdersReviewSupplierName } from "../../services/domain/presentationOrdersReviewSupplierNameIdentity";
import type { MessageKey } from "../../i18n/catalog";
import type { PurchaseDecisionPattern } from "../../services/domain/purchaseDecisionMemory";
import type { PilotReadiness } from "../../services/domain/pilotReadiness";
import {
  supplierOrderLaneDeliveryAttentionStatus,
  type SupplierOrderDeliveryEvidence
} from "../../services/domain/supplierReliability";
import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../../services/presentation/hubLoadState";
import {
  pilotReadinessAreaLabelKey,
  pilotRecommendUiGate,
  type PilotRecommendUiGate
} from "../../services/presentation/pilotRecommendUiGate";
import { canDeleteRestaurantData, canManageRestaurantData } from "../../services/tenantAccess";
import { operatingLimits } from "../../services/miseValidation";
import { captureMiseError, trackMiseEvent } from "../../services/telemetry";
import type { PurchaseRecommendation, RestaurantEmailConnection, SupplierOrder } from "../../types/mise";

type OrderLane = "drafts" | "review" | "sent" | "history";
type RecommendationAction = "approve" | "dismiss";

interface UndoAction {
  id: string;
  action: "approved" | "dismissed";
  recommendation: PurchaseRecommendation;
  busy: boolean;
}

const EMPTY_ACTIONS: Record<string, RecommendationAction | undefined> = {};

export default function OrdersScreen() {
  const { formatCompactCurrency, formatDate, formatNumber, locale, parseNumber, t } = useLocale();
  const { memberships, restaurant, usingLocalDemo } = useMiseSession();
  const canManage = canManageRestaurantData(memberships, restaurant?.id);
  const canConnectGmail = canDeleteRestaurantData(memberships, restaurant?.id);
  const [recommendations, setRecommendations] = useState<PurchaseRecommendation[]>([]);
  const [recommendationAuthorities, setRecommendationAuthorities] = useState<Record<string, PurchaseAuthorityResult>>({});
  const [purchaseDecisionPatterns, setPurchaseDecisionPatterns] = useState<PurchaseDecisionPattern[]>([]);
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [orderDeliveryEvidence, setOrderDeliveryEvidence] = useState<
    Record<string, SupplierOrderDeliveryEvidence>
  >({});
  const [spendTrend, setSpendTrend] = useState<SupplierSpendTrend>({
    basis: "estimated_orders",
    points: []
  });
  const [emailConnection, setEmailConnection] = useState<RestaurantEmailConnection | null>(null);
  const [pilotReadiness, setPilotReadiness] = useState<PilotReadiness | null>(null);
  const [readinessLoadError, setReadinessLoadError] = useState(false);
  const [lane, setLane] = useState<OrderLane>("drafts");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [quantityErrors, setQuantityErrors] = useState<Record<string, string | undefined>>({});
  const [recommendationActions, setRecommendationActions] =
    useState<Record<string, RecommendationAction | undefined>>(EMPTY_ACTIONS);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<StatusNoticeTone>("neutral");
  const [messageRestaurantId, setMessageRestaurantId] = useState<string | null>(null);
  // Restaurant-scoped so a retry never clears hub error before accepted success,
  // and a switch never carries restaurant A's failure into restaurant B.
  const [hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const recommendationLocksRef = useRef(new Set<string>());
  const undoLockRef = useRef(false);
  const requestIdRef = useRef(0);
  const loadedRestaurantRef = useRef<string | null>(null);
  const quantityLocaleRef = useRef(locale);
  const activeRestaurantIdRef = useRef<string | null>(restaurant?.id ?? null);
  activeRestaurantIdRef.current = restaurant?.id ?? null;

  function showMessage(
    nextMessage: string | null,
    restaurantId = restaurant?.id ?? null,
    tone: StatusNoticeTone = "success"
  ) {
    setMessage(nextMessage);
    setMessageTone(nextMessage ? tone : "neutral");
    setMessageRestaurantId(nextMessage ? restaurantId : null);
  }

  const load = useCallback(
    async (showLoading = false) => {
      if (!restaurant) {
        setLoading(false);
        return;
      }

      const restaurantId = restaurant.id;
      const requestId = ++requestIdRef.current;
      if (showLoading || loadedRestaurantRef.current !== restaurantId) setLoading(true);
      // Soft refresh keeps hub rows visible, but must invalidate readiness immediately.
      // Otherwise approve can race on a prior canRecommend window before the replacement
      // readiness resolves (fail-open against the pilot gate).
      // Do not clear hubLoadErrorRestaurantId here: an in-flight retry must keep the hub
      // unavailable until an accepted success lands (Greptile P1 soft-refresh fail-closed).
      if (!showLoading && loadedRestaurantRef.current === restaurantId) {
        setPilotReadiness(null);
        setReadinessLoadError(false);
      }

      try {
        const [
          nextRecommendations,
          nextAuthorities,
          nextPatterns,
          nextOrders,
          nextOrderDeliveryEvidence,
          nextEmailConnection,
          nextSpendTrend,
          nextReadiness
        ] = await Promise.all([
          fetchPurchaseRecommendations(restaurantId, "pending"),
          fetchPurchaseRecommendationAuthorities(restaurantId),
          fetchAdvisoryPurchaseDecisionPatterns(restaurantId),
          fetchSupplierOrders(restaurantId),
          fetchLatestSupplierOrderDeliveryEvidence(restaurantId),
          fetchEmailConnectionState(restaurantId),
          fetchSupplierSpendTrend(restaurantId),
          fetchPilotReadiness(restaurantId).then(
            (readiness) => ({ ok: true as const, readiness }),
            (readinessError) => {
              captureMiseError(readinessError, {
                flow: "orders",
                operation: "pilot_readiness",
                restaurant_id: restaurantId
              });
              return { ok: false as const, readiness: null };
            }
          )
        ]);
        if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;

        setRecommendations(nextRecommendations);
        setRecommendationAuthorities(nextAuthorities);
        setPurchaseDecisionPatterns(nextPatterns);
        setOrders(nextOrders);
        setOrderDeliveryEvidence(nextOrderDeliveryEvidence);
        setEmailConnection(nextEmailConnection);
        setSpendTrend(nextSpendTrend);
        setPilotReadiness(nextReadiness.ok ? nextReadiness.readiness : null);
        setReadinessLoadError(!nextReadiness.ok);
        setQuantities((current) => {
          const next: Record<string, string> = {};
          nextRecommendations.forEach((recommendation) => {
            next[recommendation.id] =
              current[recommendation.id] ?? formatNumber(recommendation.recommended_quantity, {
                maximumFractionDigits: 3
              });
          });
          return next;
        });
        loadedRestaurantRef.current = restaurantId;
        setHubLoadErrorRestaurantId(null);
      } catch (loadFailure) {
        if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) {
          captureMiseError(loadFailure, {
            flow: "orders",
            operation: "load",
            restaurant_id: restaurantId
          });
          setHubLoadErrorRestaurantId(restaurantId);
          // Fail closed: never leave a prior restaurant's readiness visible after a load failure.
          setPilotReadiness(null);
          setReadinessLoadError(true);
        }
      } finally {
        if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) setLoading(false);
      }
    },
    [formatNumber, restaurant?.id]
  );

  useEffect(() => {
    requestIdRef.current += 1;
    loadedRestaurantRef.current = null;
    recommendationLocksRef.current.clear();
    undoLockRef.current = false;
    setRecommendations([]);
    setRecommendationAuthorities({});
    setPurchaseDecisionPatterns([]);
    setOrders([]);
    setOrderDeliveryEvidence({});
    setSpendTrend({ basis: "estimated_orders", points: [] });
    setEmailConnection(null);
    setPilotReadiness(null);
    setReadinessLoadError(false);
    setQuantities({});
    setQuantityErrors({});
    setRecommendationActions(EMPTY_ACTIONS);
    setUndoAction(null);
    setMessage(null);
    setMessageTone("neutral");
    setMessageRestaurantId(null);
    setHubLoadErrorRestaurantId(null);
    setLane("drafts");
  }, [restaurant?.id]);

  useEffect(() => {
    if (!canManage) setUndoAction(null);
  }, [canManage]);

  useEffect(() => {
    if (quantityLocaleRef.current === locale) return;
    quantityLocaleRef.current = locale;
    setQuantities(Object.fromEntries(recommendations.map((recommendation) => [
      recommendation.id,
      formatNumber(recommendation.recommended_quantity, { maximumFractionDigits: 3 })
    ])));
    setQuantityErrors({});
  }, [formatNumber, locale, recommendations]);

  useFocusEffect(
    useCallback(() => {
      void load(loadedRestaurantRef.current !== restaurant?.id);
    }, [load, restaurant?.id])
  );

  useEffect(() => {
    if (!message) return undefined;
    const timeout = setTimeout(() => showMessage(null), 4200);
    return () => clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    if (!undoAction) return undefined;
    const timeout = setTimeout(() => setUndoAction(null), 7000);
    return () => clearTimeout(timeout);
  }, [undoAction?.id]);

  const hubLoadError = hubLoadErrorRestaurantId === restaurant?.id;
  const hubLoadState = resolveRestaurantScopedHubLoadState({
    restaurantId: restaurant?.id,
    loadedRestaurantId: loadedRestaurantRef.current,
    loadError: hubLoadError
  });
  const hubReady = hubLoadState === "ready";
  const hubUnavailable = hubLoadState === "error";
  const actionsEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canManage,
    hubReady
  });
  const visibleRecommendations = hubReady ? recommendations : [];
  const visibleOrders = hubReady ? orders : [];
  const visibleOrderDeliveryEvidence = hubReady ? orderDeliveryEvidence : {};
  const visibleSpendTrend = hubReady ? spendTrend.points : [];
  const spendSubtitleKey: MessageKey =
    spendTrend.basis === "invoice_lines"
      ? "orders.spend.subtitle.invoice"
      : "orders.spend.subtitle.estimated";
  // Soft-refresh errors must not render last-known Gmail as authority, and must
  // not fall through null → "not_connected" (false Link Gmail CTA).
  const visibleEmailConnection = hubReady ? emailConnection : null;
  const visiblePurchaseDecisionPatterns = hubReady ? purchaseDecisionPatterns : [];
  const readinessGate = hubReady
    ? pilotRecommendUiGate(pilotReadiness, readinessLoadError)
    : {
        canOneTapRecommend: false,
        showBanner: false,
        bannerKind: "unavailable" as const,
        attentionAreaIds: []
      };
  const visibleMessage = messageRestaurantId === restaurant?.id ? message : null;
  const visibleUndoAction = hubReady && actionsEditable ? undoAction : null;

  const groupedRecommendations = useMemo(() => {
    const groups = new Map<string, {
      supplierId: string;
      supplierName: string;
      recommendations: PurchaseRecommendation[];
    }>();
    visibleRecommendations.forEach((recommendation) => {
      const current = groups.get(recommendation.supplier_id);
      if (current) {
        current.recommendations.push(recommendation);
        return;
      }
      groups.set(recommendation.supplier_id, {
        supplierId: recommendation.supplier_id,
        supplierName: recommendation.supplier_name,
        recommendations: [recommendation]
      });
    });
    return [...groups.values()].sort((left, right) =>
      left.supplierName.localeCompare(right.supplierName) ||
      left.supplierId.localeCompare(right.supplierId)
    );
  }, [visibleRecommendations]);

  const purchaseDecisionPatternsByRecommendation = useMemo(() => {
    const patterns = new Map<string, PurchaseDecisionPattern>();
    visiblePurchaseDecisionPatterns
      .filter((pattern) => pattern.eligible && pattern.currentContext)
      .forEach((pattern) => {
        patterns.set(
          `${pattern.inventoryItemId}:${pattern.supplierId}:${pattern.recommendationSource}`,
          pattern
        );
      });
    return patterns;
  }, [visiblePurchaseDecisionPatterns]);

  const draftOrders = useMemo(
    () => visibleOrders.filter((order) => order.status === "draft"),
    [visibleOrders]
  );
  const sentOrders = useMemo(
    () => visibleOrders.filter((order) => order.status === "sent"),
    [visibleOrders]
  );
  const completedOrders = useMemo(
    () => visibleOrders.filter((order) => order.status === "completed"),
    [visibleOrders]
  );
  const sentAttentionCount = useMemo(
    () =>
      sentOrders.filter((order) =>
        Boolean(supplierOrderLaneDeliveryAttentionStatus(visibleOrderDeliveryEvidence[order.id]))
      ).length,
    [sentOrders, visibleOrderDeliveryEvidence]
  );
  const laneOptions = useMemo<readonly SegmentOption<OrderLane>[]>(
    () => {
      const draftsLabel = t("orders.lane.drafts");
      const reviewLabel = t("orders.lane.review");
      const sentLabel = t("orders.lane.sent");
      const historyLabel = t("orders.lane.history");
      return [
        {
          value: "drafts",
          label: draftsLabel,
          badge: draftOrders.length > 0 ? formatNumber(draftOrders.length) : undefined,
          accessibilityLabel: t("orders.lane.optionAccessibility", {
            lane: draftsLabel,
            count: formatNumber(draftOrders.length)
          })
        },
        {
          value: "review",
          label: reviewLabel,
          badge:
            visibleRecommendations.length > 0
              ? formatNumber(visibleRecommendations.length)
              : undefined,
          accessibilityLabel: t("orders.lane.optionAccessibility", {
            lane: reviewLabel,
            count: formatNumber(visibleRecommendations.length)
          })
        },
        {
          value: "sent",
          label: sentLabel,
          badge:
            sentAttentionCount > 0
              ? formatNumber(sentAttentionCount)
              : sentOrders.length > 0
                ? formatNumber(sentOrders.length)
                : undefined,
          accessibilityLabel: t(
            sentAttentionCount > 0
              ? "orders.lane.sentAttentionAccessibility"
              : "orders.lane.optionAccessibility",
            sentAttentionCount > 0
              ? {
                  lane: sentLabel,
                  attention: formatNumber(sentAttentionCount),
                  count: formatNumber(sentOrders.length)
                }
              : {
                  lane: sentLabel,
                  count: formatNumber(sentOrders.length)
                }
          )
        },
        {
          value: "history",
          label: historyLabel,
          badge: completedOrders.length > 0 ? formatNumber(completedOrders.length) : undefined,
          accessibilityLabel: t("orders.lane.optionAccessibility", {
            lane: historyLabel,
            count: formatNumber(completedOrders.length)
          })
        }
      ];
    },
    [
      completedOrders.length,
      draftOrders.length,
      formatNumber,
      sentAttentionCount,
      sentOrders.length,
      t,
      visibleRecommendations.length
    ]
  );
  const gmailStatus = hubUnavailable
    ? "unavailable"
    : (visibleEmailConnection?.status ?? "not_connected");
  const gmailIsConnected = gmailStatus === "connected";
  const gmailNeedsAttention = gmailStatus === "needs_reauth" || gmailStatus === "restricted";
  const gmailTitle = hubUnavailable
    ? t("orders.gmail.unavailable.title")
    : usingLocalDemo
      ? t("orders.gmail.demo.title")
      : gmailIsConnected
        ? t("orders.gmail.connected.title")
        : gmailStatus === "needs_reauth"
          ? t("orders.gmail.reauth.title")
          : t("orders.gmail.ready.title");
  const gmailBody = hubUnavailable
    ? t("orders.gmail.unavailable.body")
    : usingLocalDemo
      ? t("orders.gmail.demo.body")
      : gmailIsConnected
        ? t("orders.gmail.connected.body", {
            sender: visibleEmailConnection?.sender_email ?? t("orders.gmail.connected.fallbackSender")
          })
        : canConnectGmail
          ? t("orders.gmail.connect.body")
          : t("orders.gmail.readOnly.body");
  const gmailActionTitle = usingLocalDemo
    ? t("orders.gmail.action.viewSetup")
    : gmailIsConnected
      ? t("orders.gmail.action.manage")
      : gmailStatus === "needs_reauth"
        ? t("orders.gmail.action.reconnect")
        : t("orders.gmail.action.link");
  const showGmailAction = canConnectGmail && !hubUnavailable;

  function setRecommendationBusy(
    recommendationId: string,
    action: RecommendationAction | undefined
  ) {
    if (action) recommendationLocksRef.current.add(recommendationId);
    else recommendationLocksRef.current.delete(recommendationId);

    setRecommendationActions((current) => {
      if (action) return { ...current, [recommendationId]: action };
      const next = { ...current };
      delete next[recommendationId];
      return next;
    });
  }

  function registerUndo(
    recommendation: PurchaseRecommendation,
    action: UndoAction["action"]
  ) {
    setUndoAction({
      id: recommendation.id + "_" + Date.now(),
      action,
      recommendation,
      busy: false
    });
  }

  async function approve(recommendation: PurchaseRecommendation) {
    if (!restaurant || recommendationLocksRef.current.has(recommendation.id)) return;
    if (!actionsEditable) {
      showMessage(t("orders.error.viewOnly"), restaurant.id, "neutral");
      return;
    }
    if (!readinessGate.canOneTapRecommend) {
      router.push("/settings/pos");
      return;
    }
    const restaurantId = restaurant.id;

    const rawQuantity = quantities[recommendation.id]?.trim() ?? "";
    const nextQuantity = parseNumber(rawQuantity);
    if (
      !rawQuantity ||
      nextQuantity === null ||
      nextQuantity <= 0 ||
      nextQuantity > operatingLimits.recommendationQuantity
    ) {
      setQuantityErrors((current) => ({
        ...current,
        [recommendation.id]: t("orders.validation.quantityRange", {
          maximum: formatNumber(operatingLimits.recommendationQuantity)
        })
      }));
      return;
    }

    setQuantityErrors((current) => ({ ...current, [recommendation.id]: undefined }));
    setRecommendationBusy(recommendation.id, "approve");

    try {
      const approved = await approvePurchaseRecommendation(
        restaurantId,
        recommendation.id,
        nextQuantity
      );
      if (activeRestaurantIdRef.current !== restaurantId) return;
      registerUndo(approved, "approved");
      trackMiseEvent("recommendation_approved", {
        restaurant_id: restaurantId,
        supplier_id: recommendation.supplier_id,
        supplier_name: recommendation.supplier_name,
        urgency: recommendation.urgency
      });
      setRecommendations((current) =>
        current.filter((item) => item.id !== recommendation.id)
      );
      // MISE-005WW: pin Orders hub notice approved.item_name to ASCII C.
      // Soft-null / Unicode-padded item names fall through to
      // orders.notice.itemName.none without inventing clean item identity from
      // NBSP/em-space padding, and without letting Unicode-only space or empty
      // string interpolate a blank-looking StatusNotice item token. Leave
      // RecommendationDecisionRow item_name (#1055), Inventory hub item.item_name
      // (tip #1981 / #1056), Inventory detail item_name (#1017), SupplierDraftCard
      // line.itemName (#972), inventory count line.item_name, and
      // orders.notice.copied supplier interpolations alone.
      const approvedItemName =
        normalizeOrdersHubNoticeItemName(approved.item_name) ||
        t("orders.notice.itemName.none");
      showMessage(t("orders.notice.approved", { item: approvedItemName }), restaurantId);
    } catch (error) {
      if (activeRestaurantIdRef.current === restaurantId) {
        if (isPurchaseAuthorityBlockedError(error)) {
          setRecommendationAuthorities((current) => ({
            ...current,
            [recommendation.id]: error.authority
          }));
          const firstBlocker = error.authority.blockers[0];
          showMessage(
            firstBlocker
              ? t(purchaseAuthorityBlockerMessageKey(firstBlocker.code) as MessageKey)
              : t("orders.error.approve"),
            restaurantId,
            "danger"
          );
        } else if (isPilotReadinessBlockedError(error)) {
          showMessage(t("orders.error.readinessBlocked"), restaurantId, "danger");
        } else if (isPilotReadinessUnavailableError(error)) {
          showMessage(t("orders.error.readinessUnavailable"), restaurantId, "danger");
        } else {
          showMessage(t("orders.error.approve"), restaurantId, "danger");
        }
      }
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) {
        setRecommendationBusy(recommendation.id, undefined);
        await load(false);
      }
    }
  }

  async function dismiss(recommendation: PurchaseRecommendation) {
    if (!restaurant || recommendationLocksRef.current.has(recommendation.id)) return;
    if (!actionsEditable) {
      showMessage(t("orders.error.viewOnly"), restaurant.id, "neutral");
      return;
    }
    const restaurantId = restaurant.id;

    setRecommendationBusy(recommendation.id, "dismiss");

    try {
      const dismissed = await dismissPurchaseRecommendation(restaurantId, recommendation.id);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      registerUndo(dismissed, "dismissed");
      trackMiseEvent("recommendation_dismissed", {
        restaurant_id: restaurantId,
        supplier_id: recommendation.supplier_id,
        supplier_name: recommendation.supplier_name,
        urgency: recommendation.urgency
      });
      setRecommendations((current) =>
        current.filter((item) => item.id !== recommendation.id)
      );
      // MISE-005WW: pin Orders hub notice dismissed.item_name to ASCII C.
      const dismissedItemName =
        normalizeOrdersHubNoticeItemName(dismissed.item_name) ||
        t("orders.notice.itemName.none");
      showMessage(t("orders.notice.dismissed", { item: dismissedItemName }), restaurantId);
    } catch {
      if (activeRestaurantIdRef.current === restaurantId) {
        showMessage(t("orders.error.dismiss"), restaurantId, "danger");
      }
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) {
        setRecommendationBusy(recommendation.id, undefined);
        await load(false);
      }
    }
  }

  async function undoLastAction() {
    if (!restaurant || !undoAction || undoLockRef.current) return;
    if (!actionsEditable) {
      showMessage(t("orders.error.viewOnly"), restaurant.id, "neutral");
      setUndoAction(null);
      return;
    }
    const restaurantId = restaurant.id;

    undoLockRef.current = true;
    setUndoAction((current) => (current ? { ...current, busy: true } : current));
    try {
      const restored = await undoPurchaseRecommendationAction(
        restaurantId,
        undoAction.recommendation.id
      );
      if (activeRestaurantIdRef.current !== restaurantId) return;
      trackMiseEvent("recommendation_undo", {
        restaurant_id: restaurantId,
        supplier_id: restored.supplier_id,
        supplier_name: restored.supplier_name,
        action: undoAction.action
      });
      // MISE-005WW: pin Orders hub notice restored.item_name to ASCII C.
      const restoredItemName =
        normalizeOrdersHubNoticeItemName(restored.item_name) ||
        t("orders.notice.itemName.none");
      showMessage(t("orders.notice.undoRestored", { item: restoredItemName }), restaurantId);
      setUndoAction(null);
    } catch {
      if (activeRestaurantIdRef.current === restaurantId) {
        showMessage(t("orders.error.undo"), restaurantId, "danger");
        setUndoAction(null);
      }
    } finally {
      undoLockRef.current = false;
      if (activeRestaurantIdRef.current === restaurantId) await load(false);
    }
  }

  async function copyOrder(order: SupplierOrder) {
    try {
      await Clipboard.setStringAsync(order.order_message);
      trackMiseEvent("order_copied", {
        restaurant_id: order.restaurant_id,
        supplier_id: order.supplier_id,
        supplier_name: order.supplier_name,
        status: order.status
      });
      showMessage(t("orders.notice.copied", { supplier: order.supplier_name }), order.restaurant_id);
    } catch {
      showMessage(t("orders.error.copy"), order.restaurant_id, "danger");
    }
  }

  return (
    <Screen
      title={t("nav.orders")}
      titleAlign="left"
      loading={loading}
      action={
        <ActionIcon
          accessibilityLabel={t("orders.title")}
          onPress={() => setLane("drafts")}
          style={styles.plusButton}
        >
          <Text style={styles.plusLabel}>+</Text>
        </ActionIcon>
      }
    >
      <View style={styles.stack}>
        <SegmentedControl
          accessibilityLabel={t("orders.lane.accessibility")}
          options={laneOptions}
          value={lane}
          onValueChange={setLane}
          variant="pills"
          scrollable
          style={styles.tabs}
        />

        {hubLoadError ? (
          <RetryNotice
            title={t("orders.retry.title")}
            message={t("orders.error.load")}
            accessibilityLabel={t("orders.retry.accessibility")}
            onRetry={() => void load(true)}
          />
        ) : null}

        {!canManage ? (
          <StatusNotice
            title={t("orders.readOnly.title")}
            message={t("orders.readOnly.body")}
          />
        ) : null}

        {visibleMessage ? (
          <StatusNotice
            title={
              messageTone === "danger"
                ? t("orders.status.attention")
                : messageTone === "success"
                  ? t("orders.status.updated")
                  : t("orders.status.neutral")
            }
            message={visibleMessage}
            tone={messageTone}
          />
        ) : null}

        <OrdersPilotReadinessNotice
          gate={readinessGate}
          t={t}
          onRetry={() => void load(true)}
        />

        <MotionView key={lane} distance={4} duration={220} style={styles.laneContent}>
          {lane === "drafts" ? (
            <>
              {hubUnavailable ? null : draftOrders.length === 0 ? (
                <EmptyState
                  compact
                  title={t("orders.empty.drafts.title")}
                  body={t("orders.empty.drafts.body")}
                />
              ) : (
                draftOrders.map((order) => (
                  <SupplierDraftCard
                    key={order.id}
                    order={order}
                    onCopy={() => void copyOrder(order)}
                    onOpen={() =>
                      router.push({ pathname: "/orders/[id]", params: { id: order.id } })
                    }
                    showSend={false}
                  />
                ))
              )}

              {!hubUnavailable && visibleRecommendations.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("orders.review.ctaAction")}
                  onPress={() => setLane("review")}
                  style={({ pressed }) => [styles.pendingCard, pressed && styles.plusButtonPressed]}
                >
                  <View style={styles.pendingCopy}>
                    <Text style={styles.pendingTitle} numberOfLines={1}>
                      {groupedRecommendations.length === 1
                        ? // MISE-005WQ: pin Orders review pending-title
                          // recommendation supplier_name to ASCII C. Soft-null /
                          // Unicode-padded names fall through to
                          // orders.review.supplierName.none without inventing
                          // clean supplier identity from NBSP/em-space padding,
                          // and without letting Unicode-only space or empty
                          // string render a blank-looking pending title. Leave
                          // SupplierDraftCard (#1050), Orders detail title
                          // (#1016), miseDomain draft-order (#1034), and
                          // orders.notice.copied interpolations alone.
                          normalizeOrdersReviewSupplierName(
                            groupedRecommendations[0]?.supplierName
                          ) || t("orders.review.supplierName.none")
                        : t("orders.review.title")}
                    </Text>
                    <Text style={styles.pendingBody}>
                      {t(
                        visibleRecommendations.length === 1
                          ? "orders.review.cta.one"
                          : "orders.review.cta.other",
                        { count: formatNumber(visibleRecommendations.length) }
                      )}
                    </Text>
                  </View>
                  <Badge label={t("orders.ops.WaitingForApproval")} tone="neutral" />
                </Pressable>
              ) : null}

              <SectionSurface padding="none">
                <View style={styles.emailBlock}>
                  <View style={styles.emailMain}>
                    <View
                      style={[
                        styles.mailIcon,
                        gmailIsConnected && styles.mailIconConnected,
                        gmailNeedsAttention && styles.mailIconAttention,
                        hubUnavailable && styles.mailIconUnavailable
                      ]}
                    >
                      <Mail
                        size={icon.row}
                        color={
                          hubUnavailable
                            ? colors.danger
                            : gmailIsConnected
                              ? colors.success
                              : gmailNeedsAttention
                                ? colors.caution
                                : colors.muted
                        }
                        strokeWidth={iconStroke}
                      />
                    </View>
                    <View style={styles.emailCopy}>
                      <Text style={styles.emailTitle}>{gmailTitle}</Text>
                      <Text style={styles.emailBody} numberOfLines={hubUnavailable ? 2 : 1}>
                        {gmailBody}
                      </Text>
                    </View>
                    {showGmailAction ? (
                      <Button
                        title={gmailActionTitle}
                        variant="secondary"
                        size="compact"
                        accessibilityLabel={t("orders.gmail.settingsAccessibility")}
                        onPress={() => router.push("/settings/gmail" as never)}
                        style={styles.emailButton}
                      />
                    ) : null}
                  </View>
                  <Text style={styles.emailSecurity}>
                    {usingLocalDemo ? t("orders.gmail.security.demo") : t("orders.gmail.security.live")}
                  </Text>
                </View>
              </SectionSurface>
            </>
          ) : null}

          {lane === "review" ? (
            hubUnavailable ? null : visibleRecommendations.length === 0 ? (
              <EmptyState
                compact
                title={t("orders.review.empty.title")}
                body={t("orders.review.empty.body")}
              />
            ) : (
              <View style={styles.reviewQueue}>
                <SectionHeader
                  title={t("orders.review.title")}
                  actionTone="caution"
                  action={t(
                    visibleRecommendations.length === 1
                      ? "orders.review.total.one"
                      : "orders.review.total.other",
                    { count: formatNumber(visibleRecommendations.length) }
                  )}
                  size="compact"
                />
                {groupedRecommendations.map(({
                  supplierId,
                  supplierName,
                  recommendations: supplierRecommendations
                }) => {
                  // MISE-005WQ: pin Orders review-lane supplier header
                  // recommendation supplier_name to ASCII C. Soft-null /
                  // Unicode-padded names fall through to
                  // orders.review.supplierName.none without inventing clean
                  // supplier identity from NBSP/em-space padding, and without
                  // letting Unicode-only space or empty string render a
                  // blank-looking supplierName. Leave SupplierDraftCard
                  // (#1050), Orders detail title (#1016), miseDomain
                  // draft-order (#1034), and RecommendationDecisionRow
                  // quantity/item chrome alone.
                  const displaySupplierName =
                    normalizeOrdersReviewSupplierName(supplierName) ||
                    t("orders.review.supplierName.none");
                  return (
                  <SectionSurface key={supplierId} padding="none">
                    <View style={styles.supplierHeader}>
                      <View style={styles.supplierIcon}>
                        <Truck size={icon.inline} color={colors.success} strokeWidth={iconStroke} />
                      </View>
                      <View style={styles.supplierHeaderCopy}>
                        <Text style={styles.supplierName}>{displaySupplierName}</Text>
                        <Text style={styles.supplierMeta}>
                          {t(
                            supplierRecommendations.length === 1
                              ? "orders.review.supplier.one"
                              : "orders.review.supplier.other",
                            { count: formatNumber(supplierRecommendations.length) }
                          )}
                        </Text>
                      </View>
                    </View>
                    {supplierRecommendations.map((recommendation, index) => (
                      <RecommendationDecisionRow
                        key={recommendation.id}
                        recommendation={recommendation}
                        quantity={quantities[recommendation.id] ?? formatNumber(
                          recommendation.recommended_quantity,
                          { maximumFractionDigits: 3 }
                        )}
                        onQuantityChange={(value) => {
                          setQuantities((current) => ({ ...current, [recommendation.id]: value }));
                          setQuantityErrors((current) => ({ ...current, [recommendation.id]: undefined }));
                        }}
                        onApprove={() => void approve(recommendation)}
                        onDismiss={() => void dismiss(recommendation)}
                        action={recommendationActions[recommendation.id]}
                        error={quantityErrors[recommendation.id]}
                        authority={recommendationAuthorities[recommendation.id]}
                        purchaseDecisionPattern={purchaseDecisionPatternsByRecommendation.get(
                          `${recommendation.inventory_item_id}:${recommendation.supplier_id}:${recommendation.generation_source}`
                        )}
                        setupBlocked={!readinessGate.canOneTapRecommend}
                        readOnly={!actionsEditable}
                        showDivider={index < supplierRecommendations.length - 1}
                      />
                    ))}
                  </SectionSurface>
                  );
                })}
              </View>
            )
          ) : null}

          {lane === "sent" ? (
            <>
              {visibleSpendTrend.length >= 2 ? (
                <SectionSurface
                  title={t("orders.spend.title")}
                  subtitle={t(spendSubtitleKey)}
                >
                  <TrendLineChart
                    series={[{ values: visibleSpendTrend.map((point) => point.spend) }]}
                    labels={visibleSpendTrend.map((point) =>
                      formatDate(`${point.date}T12:00:00`, { month: "numeric", day: "numeric" })
                    )}
                    height={116}
                    formatValue={(value) => formatCompactCurrency(value, restaurant?.currency)}
                    accessibilityLabel={t(
                      spendTrend.basis === "invoice_lines"
                        ? "orders.spend.accessibility.invoice"
                        : "orders.spend.accessibility.estimated",
                      {
                        count: formatNumber(visibleSpendTrend.length),
                        latest: formatCompactCurrency(
                          visibleSpendTrend[visibleSpendTrend.length - 1]?.spend ?? 0,
                          restaurant?.currency
                        )
                      }
                    )}
                  />
                </SectionSurface>
              ) : null}
              {hubUnavailable ? null : sentOrders.length === 0 ? (
                <EmptyState
                  compact
                  title={t("orders.empty.sent.title")}
                  body={t("orders.empty.sent.body")}
                />
              ) : (
                sentOrders.map((order) => (
                  <SupplierDraftCard
                    key={order.id}
                    order={order}
                    deliveryEvidence={visibleOrderDeliveryEvidence[order.id] ?? null}
                    onCopy={() => void copyOrder(order)}
                    onOpen={() =>
                      router.push({ pathname: "/orders/[id]", params: { id: order.id } })
                    }
                  />
                ))
              )}
            </>
          ) : null}

          {lane === "history" ? (
            hubUnavailable ? null : completedOrders.length === 0 ? (
              <EmptyState
                compact
                title={t("orders.empty.history.title")}
                body={t("orders.empty.history.body")}
              />
            ) : (
              completedOrders.map((order) => (
                <SupplierDraftCard
                  key={order.id}
                  order={order}
                  deliveryEvidence={visibleOrderDeliveryEvidence[order.id] ?? null}
                  onCopy={() => void copyOrder(order)}
                  onOpen={() =>
                    router.push({ pathname: "/orders/[id]", params: { id: order.id } })
                  }
                />
              ))
            )
          ) : null}
        </MotionView>
      </View>

      {visibleUndoAction ? (
        <View style={styles.undoToast} accessibilityLiveRegion="polite">
          <RotateCcw size={icon.row} color={colors.surface} strokeWidth={iconStroke} />
          <Text style={styles.undoText} numberOfLines={2}>
            {t(
              visibleUndoAction.action === "approved"
                ? "orders.undo.approved"
                : "orders.undo.dismissed",
              {
                // MISE-005WW: pin Orders hub undo toast item_name to ASCII C.
                item:
                  normalizeOrdersHubNoticeItemName(
                    visibleUndoAction.recommendation.item_name
                  ) || t("orders.notice.itemName.none")
              }
            )}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              visibleUndoAction.action === "approved"
                ? "orders.undo.approvedAccessibility"
                : "orders.undo.dismissedAccessibility",
              {
                // MISE-005WW: pin Orders hub undo a11y item_name to ASCII C.
                item:
                  normalizeOrdersHubNoticeItemName(
                    visibleUndoAction.recommendation.item_name
                  ) || t("orders.notice.itemName.none")
              }
            )}
            disabled={visibleUndoAction.busy}
            onPress={() => void undoLastAction()}
            style={({ pressed }) => [
              styles.undoButton,
              pressed && styles.undoButtonPressed,
              visibleUndoAction.busy && styles.undoButtonDisabled
            ]}
          >
            <Text style={styles.undoButtonText}>
              {t(visibleUndoAction.busy ? "orders.undo.busy" : "orders.undo.action")}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

function OrdersPilotReadinessNotice({
  gate,
  t,
  onRetry
}: {
  gate: PilotRecommendUiGate;
  t: (key: MessageKey, values?: Record<string, string | number>) => string;
  onRetry: () => void;
}) {
  if (!gate.showBanner) return null;

  if (gate.bannerKind === "unavailable") {
    return (
      <StatusNotice
        tone="warning"
        title={t("orders.readiness.unavailableTitle")}
        message={t("orders.readiness.unavailableBody")}
        actionLabel={t("common.retry")}
        onAction={onRetry}
      />
    );
  }

  const areas = gate.attentionAreaIds
    .map((areaId) => t(pilotReadinessAreaLabelKey(areaId)))
    .join(", ");

  return (
    <StatusNotice
      tone="warning"
      title={
        gate.bannerKind === "blocked_recommend"
          ? t("orders.readiness.blockedRecommendTitle")
          : t("orders.readiness.blockedSendTitle")
      }
      message={
        gate.bannerKind === "blocked_recommend"
          ? t("orders.readiness.blockedRecommendBody", { areas })
          : t("orders.readiness.blockedSendBody", { areas })
      }
      actionLabel={t("orders.readiness.action")}
      onAction={() => router.push("/settings/pos")}
    />
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
    paddingBottom: 80
  },
  tabs: {
    marginBottom: 4
  },
  plusButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent
  },
  plusButtonPressed: {
    opacity: 0.72
  },
  plusLabel: {
    color: colors.surface,
    fontFamily: typography.families.bold,
    fontSize: 22,
    lineHeight: 24,
    marginTop: -1
  },
  pendingCard: {
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  pendingCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3
  },
  pendingTitle: {
    color: colors.text,
    ...conceptTypography.rowTitle
  },
  pendingBody: {
    color: colors.muted,
    ...conceptTypography.subtitle
  },
  laneContent: {
    gap: 8
  },
  emailBlock: {
    paddingBottom: 10,
    gap: 2
  },
  emailMain: {
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  mailIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center"
  },
  mailIconConnected: {
    backgroundColor: colors.successSoft
  },
  mailIconAttention: {
    backgroundColor: colors.cautionSoft
  },
  mailIconUnavailable: {
    backgroundColor: colors.dangerSoft
  },
  emailCopy: {
    flex: 1,
    minWidth: 0
  },
  emailTitle: {
    color: colors.text,
    ...conceptTypography.rowTitle
  },
  emailBody: {
    color: colors.muted,
    ...conceptTypography.subtitle,
    marginTop: 2
  },
  emailSecurity: {
    color: colors.faint,
    ...conceptTypography.caption,
    fontFamily: typography.families.body,
    paddingHorizontal: 12
  },
  emailButton: {
    paddingHorizontal: 8
  },
  reviewQueue: {
    gap: 8,
    paddingTop: 4
  },
  supplierHeader: {
    minHeight: 50,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  supplierIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.successSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  supplierHeaderCopy: {
    flex: 1,
    minWidth: 0
  },
  supplierName: {
    color: colors.text,
    ...conceptTypography.rowTitle
  },
  supplierMeta: {
    color: colors.muted,
    ...conceptTypography.subtitle,
    marginTop: 2
  },
  undoToast: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  undoText: {
    flex: 1,
    minWidth: 0,
    color: colors.surface,
    ...typography.caption,
    fontWeight: "500"
  },
  undoButton: {
    minWidth: 66,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10
  },
  undoButtonPressed: {
    opacity: 0.72
  },
  undoButtonDisabled: {
    opacity: 0.5
  },
  undoButtonText: {
    color: colors.surface,
    ...typography.caption
  }
});
