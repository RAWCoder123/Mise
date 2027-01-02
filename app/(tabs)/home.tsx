import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { ClipboardCheck, Package, ShoppingCart, Sparkles, Store, TriangleAlert } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import {
  getInventoryHealthTotal,
  getWellStockedPercentage,
  type InventoryHealthCounts
} from "../../components/ui/InventoryHealth";
import { InventoryHealthSummaryCard } from "../../components/ui/InventoryHealthSummaryCard";
import { OperationalRow } from "../../components/ui/OperationalRow";
import { Screen } from "../../components/ui/Screen";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { CompactMetricStrip } from "../../components/ui/CompactMetricStrip";
import { RetryNotice, StatusNotice } from "../../components/ui/StatusNotice";
import { colors, conceptTypography, fontFamilies, icon, iconStroke, radii } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import type { MessageKey, MessageValues } from "../../i18n/catalog";
import { DEMO_DATASET } from "../../services/demoData";
import type { ActivityEvent } from "../../services/domain/activityEvents";
import type {
  OperatingBrief,
  OperatingBriefApprovalCard
} from "../../services/domain/operatingBrief";
import { greetingPeriodForNow } from "../../services/domain/homeGreeting";
import {
  isPilotReadinessBlockedError,
  isPilotReadinessUnavailableError
} from "../../services/domain/pilotReadiness";
import {
  isPurchaseAuthorityBlockedError,
  purchaseAuthorityBlockerMessageKey,
  resolvePurchaseAuthorityBlockerRecovery,
  type PurchaseAuthorityResult
} from "../../services/domain/purchaseAuthority";
import { normalizeHomeStatusApprovalTitle } from "../../services/domain/homeStatusApprovalTitleIdentity";
import { normalizeHomeStatusRestaurantSummary } from "../../services/domain/homeStatusRestaurantSummaryIdentity";
import { normalizeHomeStatusTopRisk } from "../../services/domain/homeStatusTopRiskIdentity";
import { normalizeHomeStatusWhyItMatters } from "../../services/domain/homeStatusWhyItMattersIdentity";
import { normalizeHomeApprovalsApproveButtonTitle } from "../../services/domain/presentationHomeApprovalsApproveButtonTitleIdentity";
import { normalizeHomeApprovalsCardTitle } from "../../services/domain/presentationHomeApprovalsCardTitleIdentity";
import { normalizeHomeApprovalsRecommendedAction } from "../../services/domain/presentationHomeApprovalsRecommendedActionIdentity";
import { normalizeHomeApprovalsWhyItMatters } from "../../services/domain/presentationHomeApprovalsWhyItMattersIdentity";
import { normalizeHomeGreetingRestaurantName } from "../../services/domain/presentationHomeGreetingRestaurantNameIdentity";
import { normalizeHomeStatusLowStockItemName } from "../../services/domain/presentationHomeStatusLowStockItemNameIdentity";
import {
  classifyOperationalTodayTaskTiming,
  type OperationalTodayTask,
  type OperationalTodayTaskTiming
} from "../../services/domain/todayTasks";
import {
  approveOperatingDecision,
  fetchOperatingBrief,
  fetchPilotReadiness,
  fetchTodaySummary,
  type TodayCommandCenterSummary
} from "../../services/miseService";
import { runScheduledRecalculations } from "../../services/application/scheduledRecalculations";
import type { PilotReadiness } from "../../services/domain/pilotReadiness";
import type { RecalculationAttentionSummary } from "../../services/presentation/recalculationPresentation";
import {
  inventoryHealthTier,
  type InventoryHealthTier
} from "../../services/presentation/inventoryHealthPresentation";
import {
  homePilotReadinessAreaLabelKey,
  homePilotReadinessGate,
  type HomePilotReadinessGate
} from "../../services/presentation/pilotRecommendUiGate";
import { presentOperationalTodayTask } from "../../services/presentation/operationsPresentation";
import { taskRoleLabelKey } from "../../services/presentation/taskRoleLabel";
import { captureMiseError } from "../../services/telemetry";

type Translator = (key: MessageKey, values?: MessageValues) => string;

/** The stock-health chip says what the bar beneath it actually shows. */
const HEALTH_TIER_LABEL: Record<InventoryHealthTier, MessageKey> = {
  healthy: "home.health.healthy",
  watch: "home.health.watch",
  attention: "home.health.attention"
};
const HEALTH_TIER_TONE: Record<InventoryHealthTier, "success" | "warning" | "neutral"> = {
  healthy: "success",
  watch: "neutral",
  attention: "warning"
};

export default function HomeScreen() {
  const { canUseDemoMode, continueWithDemo, restaurant, user } = useMiseSession();
  const { formatCurrency, formatDate, formatNumber, t, locale } = useLocale();
  const [summary, setSummary] = useState<TodayCommandCenterSummary | null>(null);
  const [brief, setBrief] = useState<OperatingBrief | null>(null);
  const [pilotReadiness, setPilotReadiness] = useState<PilotReadiness | null>(null);
  const [readinessLoadError, setReadinessLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [approvalNotice, setApprovalNotice] = useState<string | null>(null);
  const [approvalAuthorities, setApprovalAuthorities] = useState<
    Record<string, PurchaseAuthorityResult>
  >({});
  const [loadedRestaurantId, setLoadedRestaurantId] = useState<string | null>(null);
  const [recalcAttention, setRecalcAttention] =
    useState<RecalculationAttentionSummary | null>(null);
  const requestIdRef = useRef(0);
  const activeRestaurantIdRef = useRef<string | null>(restaurant?.id ?? null);
  const lastSeenSessionRef = useRef<{ restaurantId: string; value: string } | null>(null);
  activeRestaurantIdRef.current = restaurant?.id ?? null;

  useEffect(() => {
    requestIdRef.current += 1;
    setSummary(null);
    setBrief(null);
    setPilotReadiness(null);
    setReadinessLoadError(false);
    setLoadedRestaurantId(null);
    setError(null);
    setApprovingId(null);
    setApprovalNotice(null);
    setApprovalAuthorities({});
    setRecalcAttention(null);
    lastSeenSessionRef.current = null;
    setLoading(Boolean(restaurant));
  }, [restaurant?.id]);

  const load = useCallback(async () => {
    if (!restaurant) {
      setLoading(false);
      return;
    }

    const restaurantId = restaurant.id;
    const requestId = ++requestIdRef.current;
    setError(null);
    setLoading(true);
    try {
      let lastSeenAt = lastSeenSessionRef.current?.restaurantId === restaurantId
        ? lastSeenSessionRef.current.value
        : null;
      if (!lastSeenAt) {
        const openedAt = new Date().toISOString();
        try {
          const stored = await AsyncStorage.getItem(operatingBriefSeenKey(restaurantId));
          lastSeenAt = stored && Number.isFinite(Date.parse(stored))
            ? new Date(stored).toISOString()
            : new Date(Date.parse(openedAt) - 12 * 60 * 60 * 1000).toISOString();
          await AsyncStorage.setItem(operatingBriefSeenKey(restaurantId), openedAt);
        } catch {
          lastSeenAt = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
        }
        lastSeenSessionRef.current = { restaurantId, value: lastSeenAt };
      }
      // Dispatch any due recalculation cycles before reading, so the screen
      // always renders post-recalculation state rather than racing it.
      const recalculation = await runScheduledRecalculations({
        restaurantId,
        restaurantTimeZone: restaurant.timezone
      });
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      setRecalcAttention(recalculation);

      const [nextSummary, nextBrief, nextReadiness] = await Promise.all([
        fetchTodaySummary(restaurantId),
        fetchOperatingBrief(restaurantId, { lastSeenAt }),
        fetchPilotReadiness(restaurantId).then(
          (readiness) => ({ ok: true as const, readiness }),
          (readinessError) => {
            captureMiseError(readinessError, {
              flow: "home",
              operation: "pilot_readiness",
              restaurant_id: restaurantId
            });
            return { ok: false as const, readiness: null };
          }
        )
      ]);
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      setSummary(nextSummary);
      setBrief(nextBrief);
      setPilotReadiness(nextReadiness.ok ? nextReadiness.readiness : null);
      setReadinessLoadError(!nextReadiness.ok);
      setLoadedRestaurantId(restaurantId);
    } catch (loadError) {
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      captureMiseError(loadError, { flow: "home", operation: "load", restaurant_id: restaurantId });
      setError(t("home.error"));
      // Fail closed: never leave a prior restaurant's readiness visible after a load failure.
      setPilotReadiness(null);
      setReadinessLoadError(true);
    } finally {
      if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) setLoading(false);
    }
  }, [restaurant?.id, restaurant?.timezone, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        lastSeenSessionRef.current = null;
      };
    }, [load])
  );

  async function openDemo() {
    await continueWithDemo({
      preset: DEMO_DATASET.id,
      name: DEMO_DATASET.restaurant.name,
      cuisine_type: DEMO_DATASET.restaurant.cuisineType,
      posProvider: DEMO_DATASET.defaultPosProvider
    });
    router.replace("/home");
  }

  const visibleSummary = loadedRestaurantId === restaurant?.id ? summary : null;
  const visibleBrief = loadedRestaurantId === restaurant?.id ? brief : null;
  const visibleReadiness = loadedRestaurantId === restaurant?.id ? pilotReadiness : null;
  const visibleReadinessLoadError =
    loadedRestaurantId === restaurant?.id ? readinessLoadError : false;
  const readinessGate = homePilotReadinessGate(visibleReadiness, visibleReadinessLoadError);

  if (!restaurant) {
    return (
      <Screen title={t("nav.home")} subtitle={t("home.subtitle.noRestaurant")}>
        <EmptyState
          title={t("workspace.none.title")}
          body={t(canUseDemoMode ? "workspace.none.demoBody" : "workspace.none.body")}
          illustration={<Store size={icon.emphasis} color={colors.muted} strokeWidth={iconStroke} />}
        />
        <Button
          title={t(canUseDemoMode ? "workspace.none.demoAction" : "workspace.none.setupAction")}
          onPress={canUseDemoMode ? openDemo : () => router.replace("/setup")}
          fullWidth
          style={styles.emptyButton}
        />
      </Screen>
    );
  }

  const greetingName = firstName(user?.name) || t("home.greeting.fallbackName");

  // MISE-005WJ: pin Home greeting restaurant.name to ASCII C.
  // Soft-null / Unicode-padded restaurant names fall through to
  // home.greeting.subtext.none without inventing clean restaurant identity from
  // NBSP/em-space padding, and without letting Unicode-only space or empty
  // string interpolate a blank-looking restaurant into home.greeting.subtext.
  // Soft-seq tip adaptations preserve StatusNotice topRisk / summary /
  // whyItMatters / approval titles, ApprovalsSection whyItMatters /
  // recommendedAction / card.title / approve-button a11y ASCII C, Home
  // POS/Gmail connection-failure StatusNotice titles, pilot-readiness one-tap
  // gate, purchase-authority recovery CTAs, and StatusNotice low-stock
  // itemName ASCII C from tip #1979. Leave Autonomy subtitle restaurant.name
  // (#1043), Memory subtitle restaurant.name (#1042), Activity History
  // subtitle restaurant.name (#1041), Support/Privacy/Count/Insights
  // subtitleRestaurant, Settings profile restaurant name (#1021), Sales Import
  // hero restaurant name (#1022), Today title restaurant-name (#968), branding
  // initials (#967), Ask Mise restaurant.name, Settings workspace item.name,
  // team subtitle restaurant.name, Inventory hub item.item_name (#1056), and
  // Daily Report sales top-item itemName (#1063) alone.
  const homeGreetingRestaurantName = normalizeHomeGreetingRestaurantName(restaurant.name);

  return (
    <Screen loading={loading}>
      <View style={styles.stack}>
        {/* The restaurant chip lives in the brand chrome (see Screen.tsx), the
            way the concept binds it to the wordmark. */}
        <View style={styles.greetingBlock}>
          <Text style={styles.greeting}>{t(greetingKeyForRestaurant(restaurant.timezone), { name: greetingName })}</Text>
          <Text style={styles.greetingSubtext} numberOfLines={2}>
            {homeGreetingRestaurantName
              ? t("home.greeting.subtext", { restaurant: homeGreetingRestaurantName })
              : t("home.greeting.subtext.none")}
          </Text>
          {visibleBrief?.demoLabeled ? (
            <Text style={styles.demoLabel}>{t("home.demo.label")}</Text>
          ) : null}
        </View>

        {error ? (
          <RetryNotice
            title={t("home.retry.title")}
            message={error}
            retryLabel={t("common.retry")}
            accessibilityLabel={t("home.retry.accessibility")}
            onRetry={() => void load()}
          />
        ) : null}

        {recalcAttention ? (
          <StatusNotice
            tone="warning"
            title={t("home.recalculation.title")}
            message={
              recalcAttention.state === "unavailable"
                ? t("home.recalculation.unavailable")
                : t(
                    recalcAttention.deadLetteredCount === 1
                      ? "home.recalculation.body.one"
                      : "home.recalculation.body.other",
                    { count: formatNumber(recalcAttention.deadLetteredCount) }
                  )
            }
            actionLabel={t("home.recalculation.action")}
            onAction={() => router.push("/more/activity")}
          />
        ) : null}

        <HomePilotReadinessNotice gate={readinessGate} t={t} onRetry={() => void load()} />

        {visibleBrief ? <RestaurantStatusCard brief={visibleBrief} t={t} /> : null}

        {visibleSummary ? (
          <>
            <HomeMetrics
              summary={visibleSummary}
              formatSalesCurrency={(value, currency) =>
                formatCurrency(value, { currency, maximumFractionDigits: 0 })
              }
              formatNumber={formatNumber}
              t={t}
            />
            <DailyBriefing summary={visibleSummary} formatNumber={formatNumber} t={t} />
            <InventoryBrief counts={visibleSummary.inventoryHealth} formatNumber={formatNumber} t={t} />
            <TopTasks
              tasks={visibleSummary.operationalTasks}
              restaurantTimeZone={visibleSummary.restaurantTimeZone}
              locale={locale}
              t={t}
            />
          </>
        ) : null}

        {approvalNotice ? (
          <Text style={styles.approvalNotice} accessibilityLiveRegion="polite">
            {approvalNotice}
          </Text>
        ) : null}

        {visibleBrief ? (
          <ApprovalsSection
            brief={visibleBrief}
            approvingId={approvingId}
            approvalAuthorities={approvalAuthorities}
            canOneTapRecommend={readinessGate.canOneTapRecommend}
            t={t}
            onApprove={async (card) => {
              if (!restaurant || approvingId) return;
              if (!card.recommendationId) {
                if (card.actionId && card.orderId) {
                  router.push({ pathname: "/orders/[id]", params: { id: card.orderId } });
                } else {
                  router.push("/orders");
                }
                return;
              }
              if (!readinessGate.canOneTapRecommend) {
                router.push("/settings/pos");
                return;
              }
              setApprovingId(card.id);
              setApprovalNotice(null);
              setApprovalAuthorities((current) => {
                if (!(card.id in current)) return current;
                const next = { ...current };
                delete next[card.id];
                return next;
              });
              try {
                await approveOperatingDecision(restaurant.id, {
                  recommendationId: card.recommendationId,
                  actionId: card.actionId,
                  quantity: card.quantity ?? undefined
                });
                if (activeRestaurantIdRef.current !== restaurant.id) return;
                setApprovalNotice(t("home.approvals.approved"));
                await load();
              } catch (approveError) {
                captureMiseError(approveError, {
                  flow: "home",
                  operation: "approve",
                  restaurant_id: restaurant.id
                });
                if (activeRestaurantIdRef.current !== restaurant.id) return;
                if (isPurchaseAuthorityBlockedError(approveError)) {
                  setApprovalAuthorities((current) => ({
                    ...current,
                    [card.id]: approveError.authority
                  }));
                  const firstBlocker = approveError.authority.blockers[0];
                  setApprovalNotice(
                    firstBlocker
                      ? t(purchaseAuthorityBlockerMessageKey(firstBlocker.code) as MessageKey)
                      : t("home.approvals.approveError")
                  );
                } else if (isPilotReadinessBlockedError(approveError)) {
                  setApprovalNotice(t("home.approvals.readinessBlocked"));
                } else if (isPilotReadinessUnavailableError(approveError)) {
                  setApprovalNotice(t("home.approvals.readinessUnavailable"));
                } else {
                  setApprovalNotice(t("home.approvals.approveError"));
                }
              } finally {
                if (activeRestaurantIdRef.current === restaurant.id) setApprovingId(null);
              }
            }}
          />
        ) : null}

        {visibleBrief ? <ActivitySection brief={visibleBrief} formatDate={formatDate} t={t} /> : null}

        <Button
          title={t("home.ask.entry")}
          accessibilityLabel={t("home.ask.accessibility")}
          variant="secondary"
          icon={<Sparkles size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
          onPress={() => router.push("/ask-mise" as never)}
          fullWidth
        />
      </View>
    </Screen>
  );
}

function HomePilotReadinessNotice({
  gate,
  t,
  onRetry
}: {
  gate: HomePilotReadinessGate;
  t: Translator;
  onRetry: () => void;
}) {
  if (!gate.showBanner) return null;

  if (gate.bannerKind === "unavailable") {
    return (
      <StatusNotice
        tone="warning"
        title={t("home.readiness.unavailableTitle")}
        message={t("home.readiness.unavailableBody")}
        actionLabel={t("common.retry")}
        onAction={onRetry}
      />
    );
  }

  const areas = gate.attentionAreaIds
    .map((areaId) => t(homePilotReadinessAreaLabelKey(areaId)))
    .join(", ");

  return (
    <StatusNotice
      tone="warning"
      title={
        gate.bannerKind === "blocked_recommend"
          ? t("home.readiness.blockedRecommendTitle")
          : t("home.readiness.blockedSendTitle")
      }
      message={
        gate.bannerKind === "blocked_recommend"
          ? t("home.readiness.blockedRecommendBody", { areas })
          : t("home.readiness.blockedSendBody", { areas })
      }
      actionLabel={t("home.readiness.action")}
      onAction={() => router.push("/settings/pos")}
    />
  );
}

function RestaurantStatusCard({
  brief,
  t
}: {
  brief: OperatingBrief;
  t: Translator;
}) {
  // A healthy morning needs no banner at all — the concept only shows this
  // block when something is actually wrong.
  if (brief.restaurantStatus.status === "on_track") return null;

  const statusKey =
    brief.restaurantStatus.status === "attention_needed"
      ? "home.status.attention_needed"
      : "home.status.at_risk";

  // The concept names the actual problem in the headline — "Low stock: Chicken
  // Breast" — and keeps the status word as the qualifier. `topRisk` is the
  // brief's own pick for the single most pressing issue, so lead with it and
  // only fall back to the generic status sentence when it has nothing.
  // MISE-005YF: pin Home StatusNotice restaurantStatus.topRisk to ASCII C.
  // Soft-null empty / Unicode-padded / unsafe topRisk copy so the StatusNotice
  // message falls through to approvalWhyItMatters / restaurantStatusSummary /
  // t(statusKey). Prior `.trim()` path let em-space-padded topRisk invent gate
  // equality and skip the intentional why-it-matters / summary fallthrough.
  // Soft-seq tip adaptations preserve StatusNotice summary / whyItMatters /
  // approval titles, ApprovalsSection ASCII-C pins, POS/Gmail
  // connection-failure message precedence, pilot-readiness one-tap gate,
  // purchase-authority recovery CTAs, and Home greeting restaurant.name ASCII C.
  const topRisk = normalizeHomeStatusTopRisk(brief.restaurantStatus.topRisk);
  const primaryMenuRisk = brief.outlook.menuRisks[0];
  const primaryApproval = brief.needsApproval[0];
  // MISE-005VC: pin StatusNotice approval title to ASCII C.
  // Soft-null / Unicode-padded titles fall through to the localized status
  // key without inventing a clean headline via Unicode `.trim()`, and without
  // letting raw truthy Unicode-only space bypass that fallback. Soft-seq tip
  // adaptations keep POS/Gmail connection-failure titles ahead of this gate.
  const approvalTitle = normalizeHomeStatusApprovalTitle(primaryApproval?.title);
  // MISE-005YD: pin Home StatusNotice primaryApproval.whyItMatters to ASCII C.
  // Soft-null empty / Unicode-padded / unsafe why copy so the StatusNotice
  // message falls through to restaurantStatusSummary without inventing clean
  // reason equality via Unicode String#trim. Prior `??` path let non-nullish
  // Unicode-only space or empty string render a blank-looking StatusNotice
  // message and block the restaurant-status summary fallback. Soft-seq tip
  // adaptations preserve StatusNotice approval titles, Approvals Section
  // ASCII-C pins, and POS/Gmail connection-failure message precedence.
  const approvalWhyItMatters = normalizeHomeStatusWhyItMatters(
    primaryApproval?.whyItMatters
  );
  // MISE-005YE: pin Home StatusNotice restaurantStatus.summary to ASCII C.
  // Soft-null empty / Unicode-padded / unsafe summary copy so the StatusNotice
  // message falls through to t(statusKey) without inventing clean summary
  // equality via Unicode String#trim. Prior raw-summary path let non-nullish
  // Unicode-only space or empty string render a blank-looking StatusNotice
  // message with no intentional localized status-sentence fallback. Soft-seq
  // tip adaptations preserve StatusNotice whyItMatters / approval titles,
  // ApprovalsSection ASCII-C pins, POS/Gmail connection-failure message
  // precedence, pilot-readiness one-tap gate, purchase-authority recovery
  // CTAs, and Home greeting restaurant.name ASCII C. Soft-seq StatusNotice
  // topRisk ASCII C (#1138) now soft-nulls the topRisk gate ahead of this
  // summary fallback.
  const restaurantStatusSummary = normalizeHomeStatusRestaurantSummary(
    brief.restaurantStatus.summary
  );
  const posConnectionError = brief.outlook.posConnectionStatus === "error";
  const emailConnectionError = brief.outlook.emailConnectionStatus === "error";

  return (
    <StatusNotice
      variant="row"
      tone={
        posConnectionError ||
        emailConnectionError ||
        brief.restaurantStatus.status === "at_risk"
          ? "danger"
          : "warning"
      }
      title={
        primaryMenuRisk
          ? t("home.alert.lowStock.itemTitle", {
              // MISE-005ZT: pin Home StatusNotice low-stock primaryMenuRisk.itemName
              // to ASCII C. Soft-null empty / Unicode-padded / unsafe inventory
              // names before home.alert.lowStock.itemTitle interpolations so
              // blank-looking `{item}` slots cannot render through the prior
              // always-pass path; fall through to localized
              // home.alert.lowStock.itemName.none. Soft-seq tip adaptations
              // preserve StatusNotice topRisk / summary / whyItMatters /
              // approval titles, ApprovalsSection ASCII-C pins, POS/Gmail
              // connection-failure StatusNotice titles, pilot-readiness one-tap
              // gate, purchase-authority recovery CTAs, and Home greeting
              // restaurant.name ASCII C.
              item:
                normalizeHomeStatusLowStockItemName(primaryMenuRisk.itemName) ||
                t("home.alert.lowStock.itemName.none")
            })
          : posConnectionError
            ? t("home.alert.posSync.title")
            : emailConnectionError
              ? t("home.alert.gmailSync.title")
              : approvalTitle || t(statusKey)
      }
      message={
        posConnectionError && !primaryMenuRisk
          ? brief.outlook.posConnectionDetail
          : emailConnectionError && !primaryMenuRisk
            ? brief.outlook.emailConnectionDetail
            : topRisk
              ? t(statusKey)
              : approvalWhyItMatters || restaurantStatusSummary || t(statusKey)
      }
      onPress={() =>
        router.push(
          posConnectionError && !primaryMenuRisk
            ? "/settings/pos"
            : emailConnectionError && !primaryMenuRisk
              ? "/settings/gmail"
              : primaryApproval
                ? "/orders"
                : "/today"
        )
      }
    />
  );
}

function ApprovalsSection({
  brief,
  approvingId,
  approvalAuthorities,
  canOneTapRecommend,
  t,
  onApprove
}: {
  brief: OperatingBrief;
  approvingId: string | null;
  approvalAuthorities: Record<string, PurchaseAuthorityResult>;
  canOneTapRecommend: boolean;
  t: Translator;
  onApprove: (card: OperatingBriefApprovalCard) => void | Promise<void>;
}) {
  const cards = brief.needsApproval.slice(0, 3);
  return (
    <View style={styles.section}>
      <SectionHeader
        title={t("home.approvals.title")}
        action={t("home.approvals.action")}
        onAction={() => router.push("/orders")}
      />
      {cards.length === 0 ? (
        <Text style={styles.emptyCopy}>{t("home.approvals.empty")}</Text>
      ) : (
        cards.map((card) => {
          const canOneTap = Boolean(card.recommendationId) && canOneTapRecommend;
          const reviewSetup = Boolean(card.recommendationId) && !canOneTapRecommend;
          const authority = approvalAuthorities[card.id];
          const authorityBlockers = authority?.blockers ?? [];
          const approvalBlocked = authority?.ready === false;
          // MISE-005ACA: pin Home ApprovalsSection approve/review Button a11y
          // card.title to ASCII C. Soft-null empty / Unicode-padded /
          // control-bearing titles before home.approvals.approveAccessibility
          // / reviewAccessibility interpolations so padding cannot invent a
          // clean approval identity and blank-looking titles fall through to
          // localized home.approvals.approveAccessibility.title.none.
          // MISE-005WO: pin Home ApprovalsSection cardTitle Text display to
          // ASCII C. Soft-null / Unicode-padded titles fall through to
          // home.approvals.cardTitle.none without inventing clean approval
          // identity from NBSP/em-space padding.
          // MISE-005YB: pin Home ApprovalsSection card.recommendedAction to
          // ASCII C. Soft-null / Unicode-padded recommended actions fall
          // through to home.approvals.recommendedAction.none without inventing
          // clean action copy from NBSP/em-space padding, and without letting
          // Unicode-only space or empty string render a blank-looking cardBody.
          // MISE-005YC: pin Home ApprovalsSection card.whyItMatters to ASCII C.
          // Soft-null empty / Unicode-padded / unsafe why copy so metaLine falls
          // through to home.approvals.whyItMatters.none without inventing clean
          // reason equality via Unicode String#trim. Leave StatusNotice approval
          // titles (#1011) alone. Preserve tip pilot-readiness one-tap gate,
          // reviewSetup copy, and purchase-authority recovery CTAs.
          const approveButtonTitle =
            normalizeHomeApprovalsApproveButtonTitle(card.title) ||
            t("home.approvals.approveAccessibility.title.none");
          const cardTitle =
            normalizeHomeApprovalsCardTitle(card.title) ||
            t("home.approvals.cardTitle.none");
          const recommendedAction =
            normalizeHomeApprovalsRecommendedAction(card.recommendedAction);
          const whyItMatters = normalizeHomeApprovalsWhyItMatters(card.whyItMatters);
          return (
            <View key={card.id} style={styles.briefCard}>
              <Text style={styles.cardTitle}>{cardTitle}</Text>
              <Text style={styles.cardBody}>
                {recommendedAction || t("home.approvals.recommendedAction.none")}
              </Text>
              <Text style={styles.metaLine}>
                {t("home.approvals.why")}: {whyItMatters || t("home.approvals.whyItMatters.none")}
              </Text>
              {reviewSetup ? (
                <Text style={styles.metaLine}>{t("home.approvals.readinessBlockedHint")}</Text>
              ) : null}
              {approvalBlocked ? (
                <View style={styles.blockerPanel} accessibilityLiveRegion="polite">
                  <Text style={styles.blockerTitle}>{t("orders.authority.title")}</Text>
                  {authorityBlockers.slice(0, 3).map((blocker) => {
                    const recovery = authority
                      ? resolvePurchaseAuthorityBlockerRecovery(blocker.code, authority.evidence)
                      : null;
                    return (
                      <View key={blocker.code} style={styles.blockerRow}>
                        <Text style={styles.blockerText}>
                          {t(purchaseAuthorityBlockerMessageKey(blocker.code) as MessageKey)}
                        </Text>
                        {recovery ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t(recovery.labelKey)}
                            onPress={() => router.push(recovery.href as never)}
                            style={({ pressed }) => [
                              styles.blockerRecovery,
                              pressed && styles.pressed
                            ]}
                          >
                            <Text style={styles.blockerRecoveryText}>{t(recovery.labelKey)}</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                  {authorityBlockers.length > 3 ? (
                    <Text style={styles.blockerText}>
                      {t("orders.authority.more", { count: authorityBlockers.length - 3 })}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              <View style={styles.approvalActions}>
                <Button
                  title={
                    approvingId === card.id
                      ? t("home.approvals.approving")
                      : canOneTap
                        ? t("home.approvals.approve")
                        : reviewSetup
                          ? t("home.approvals.reviewSetup")
                          : t("home.approvals.review")
                  }
                  accessibilityLabel={
                    canOneTap
                      ? t("home.approvals.approveAccessibility", {
                          title: approveButtonTitle
                        })
                      : t("home.approvals.reviewAccessibility", {
                          title: approveButtonTitle
                        })
                  }
                  accessibilityState={{
                    disabled: Boolean(approvingId) || (canOneTap && approvalBlocked)
                  }}
                  onPress={() => void onApprove(card)}
                  disabled={Boolean(approvingId) || (canOneTap && approvalBlocked)}
                  style={styles.approvalButton}
                />
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

function ActivitySection({
  brief,
  formatDate,
  t
}: {
  brief: OperatingBrief;
  formatDate: (value: string, options?: Intl.DateTimeFormatOptions) => string;
  t: Translator;
}) {
  const events = brief.liveActivity.slice(0, 5);
  return (
    <View style={styles.section}>
      <SectionHeader
        title={t("home.activity.title")}
        action={t("home.activity.history")}
        onAction={() => router.push("/more/activity" as never)}
      />
      {events.length === 0 ? (
        <Text style={styles.emptyCopy}>{t("home.activity.empty")}</Text>
      ) : (
        events.map((event) => (
          <ActivityRow key={event.id} event={event} formatDate={formatDate} />
        ))
      )}
    </View>
  );
}

function ActivityRow({
  event,
  formatDate
}: {
  event: ActivityEvent;
  formatDate: (value: string, options?: Intl.DateTimeFormatOptions) => string;
}) {
  // The clock must read in the restaurant's timezone. This used to slice the
  // ISO string, which showed UTC to every restaurant that isn't on it.
  const time = Number.isFinite(Date.parse(event.occurredAt))
    ? formatDate(event.occurredAt, { hour: "2-digit", minute: "2-digit" })
    : "--:--";
  return (
    <View style={styles.activityRow}>
      <Text style={styles.activityTime}>{time}</Text>
      <View style={styles.activityCopy}>
        <Text style={styles.activityTitle} numberOfLines={1}>{event.title}</Text>
        <Text style={styles.activitySummary} numberOfLines={2}>{event.summary}</Text>
      </View>
    </View>
  );
}

function HomeMetrics({
  summary,
  formatSalesCurrency,
  formatNumber,
  t
}: {
  summary: TodayCommandCenterSummary;
  formatSalesCurrency: (value: number, currency?: string) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  t: Translator;
}) {
  const openTasks = summary.operationalTasks.filter((task) => task.status === "open");
  const highPriority = openTasks.filter((task) => task.priority === "urgent" || task.priority === "high").length;
  const salesDelta = buildSalesDelta(summary, formatNumber);
  // Average ticket gives the second cell a real comparison instead of a gap.
  const averageTicket =
    summary.itemsSold > 0
      ? formatSalesCurrency(summary.salesToday / summary.itemsSold, summary.restaurantCurrency)
      : undefined;

  return (
    <View style={styles.metricsBlock}>
      <SectionHeader
        title={t("home.glance.title")}
        action={t("common.viewAll")}
        onAction={() => router.push("/insights")}
      />
      <CompactMetricStrip
        accessibilityLabel={t("home.metrics.accessibility")}
        metrics={[
          {
            id: "sales",
            label: t("home.metric.sales"),
            value: formatSalesCurrency(summary.salesToday, summary.restaurantCurrency),
            delta: salesDelta?.label,
            deltaTone: salesDelta?.tone === "success" ? "success" : salesDelta?.tone === "danger" ? "danger" : "default",
            comparison: salesDelta ? t("home.metric.vsYesterday") : undefined
          },
          {
            id: "sold",
            label: t("home.metric.itemsSold"),
            value: formatNumber(summary.itemsSold),
            delta: averageTicket,
            deltaTone: "default",
            comparison: averageTicket ? t("home.metric.avgTicket") : undefined
          },
          {
            id: "tasks",
            label: t("home.metric.openTasks"),
            value: formatNumber(openTasks.length),
            delta: highPriority > 0 ? formatNumber(highPriority) : undefined,
            deltaTone: "danger",
            comparison: highPriority > 0 ? t("home.metric.highPriority") : undefined
          },
          {
            id: "orders",
            label: t("home.metric.orderReview"),
            // The numeral stays ink like every other cell. Colouring the value
            // amber made "awaiting review" read as an error and broke the
            // restraint the concept keeps across the glance strip — only the
            // small qualifier beneath it carries status colour.
            value: formatNumber(summary.pendingRecommendations),
            delta:
              summary.pendingRecommendations > 0
                ? formatNumber(summary.pendingRecommendations)
                : undefined,
            deltaTone: "caution",
            comparison:
              summary.pendingRecommendations > 0 ? t("home.metric.awaiting") : undefined
          }
        ]}
      />
    </View>
  );
}

function DailyBriefing({
  summary,
  formatNumber,
  t
}: {
  summary: TodayCommandCenterSummary;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  t: Translator;
}) {
  const { formatDate } = useLocale();
  // Read the operating date in the restaurant's zone, matching the rest of the
  // screen — a device clock would date the briefing wrong for a travelling owner.
  const dateLabel = t("home.brief.date", {
    date: formatDate(`${summary.operatingDate}T12:00:00.000Z`, {
      timeZone: "UTC",
      month: "short",
      day: "numeric"
    })
  });
  const openTasks = summary.operationalTasks.filter((task) => task.status === "open").length;
  const stockAlerts = summary.inventoryHealth.watch + summary.inventoryHealth.low + summary.inventoryHealth.critical;
  const reorderCount = summary.inventoryHealth.low + summary.inventoryHealth.critical;
  const highPriority = summary.operationalTasks.filter(
    (task) => task.status === "open" && (task.priority === "urgent" || task.priority === "high")
  ).length;
  const rows = [
    {
      id: "tasks",
      label: t(openTasks === 1 ? "home.brief.bullet.tasks.one" : "home.brief.bullet.tasks.other", {
        count: formatNumber(openTasks)
      }),
      sublabel: t("home.brief.sub.tasks", { count: formatNumber(highPriority) }),
      icon: <ClipboardCheck size={12} color={openTasks > 0 ? colors.danger : colors.success} strokeWidth={iconStroke} />,
      tint: openTasks > 0 ? colors.dangerSoft : colors.successSoft
    },
    {
      id: "orders",
      label: t(summary.pendingRecommendations === 1 ? "home.brief.bullet.orders.one" : "home.brief.bullet.orders.other", {
        count: formatNumber(summary.pendingRecommendations)
      }),
      sublabel: t("home.brief.sub.orders", { count: formatNumber(summary.pendingRecommendations) }),
      icon: (
        <ShoppingCart
          size={12}
          color={summary.pendingRecommendations > 0 ? colors.caution : colors.success}
          strokeWidth={iconStroke}
        />
      ),
      tint: summary.pendingRecommendations > 0 ? colors.cautionSoft : colors.successSoft
    },
    {
      id: "stock",
      label: t(stockAlerts === 1 ? "home.brief.bullet.stock.one" : "home.brief.bullet.stock.other", {
        count: formatNumber(stockAlerts)
      }),
      sublabel: t("home.brief.sub.stock", { count: formatNumber(reorderCount) }),
      icon: <TriangleAlert size={12} color={stockAlerts > 0 ? colors.warning : colors.success} strokeWidth={iconStroke} />,
      tint: stockAlerts > 0 ? colors.warningSoft : colors.successSoft
    }
  ];

  return (
    /**
     * One card, heading inside.
     *
     * This block used to be a section header ("Daily Brief") wrapping a card
     * that then repeated its own heading ("What needs you before service"), so
     * the same idea was announced twice and the card read as a container rather
     * than as the briefing itself. The concept states it once, at the top of the
     * one surface, with the operating date beneath it.
     */
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("home.brief.title")}
      onPress={() => router.push("/today")}
      style={({ pressed }) => [styles.briefingCard, pressed && styles.pressed]}
    >
      <Text style={styles.briefingTitle}>{t("home.brief.title")}</Text>
      <Text style={styles.briefingDate}>{dateLabel}</Text>
      <View style={styles.briefingRows}>
        {rows.map((row) => (
          <View key={row.id} style={styles.briefingRow}>
            <View style={[styles.briefingIcon, { backgroundColor: row.tint }]}>{row.icon}</View>
            <View style={styles.briefingRowCopy}>
              <Text numberOfLines={1} style={styles.briefingText}>{row.label}</Text>
              <Text numberOfLines={1} style={styles.briefingSub}>{row.sublabel}</Text>
            </View>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function InventoryBrief({
  counts,
  formatNumber,
  t
}: {
  counts: InventoryHealthCounts;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  t: Translator;
}) {
  const total = getInventoryHealthTotal(counts);
  const healthy = getWellStockedPercentage(counts);
  const percent = formatNumber(healthy / 100, { style: "percent", maximumFractionDigits: 0 });
  const tier = inventoryHealthTier(counts);

  return (
    <View style={styles.healthSection}>
      <SectionHeader
        title={t("home.health.title")}
        action={t("home.health.action")}
        onAction={() => router.push("/inventory")}
      />
      <InventoryHealthSummaryCard
        layout="inline"
        counts={counts}
        percentLabel={total === 0 ? formatNumber(0, { style: "percent" }) : percent}
        chipLabel={t(HEALTH_TIER_LABEL[tier])}
        chipTone={HEALTH_TIER_TONE[tier]}
      />
    </View>
  );
}

function TopTasks({
  tasks,
  restaurantTimeZone,
  locale,
  t
}: {
  tasks: OperationalTodayTask[];
  restaurantTimeZone: string;
  locale: Parameters<typeof presentOperationalTodayTask>[0];
  t: Translator;
}) {
  const openTasks = tasks.filter((task) => task.status === "open").slice(0, 2);
  return (
    <View style={styles.tasksSection}>
      <SectionHeader
        title={t("home.tasks.title")}
        action={t("common.viewAll")}
        onAction={() => router.push("/today")}
      />
      {openTasks.length === 0 ? (
        <Text style={styles.emptyCopy}>{t("home.tasks.empty")}</Text>
      ) : (
        openTasks.map((task) => (
          <HomeTaskRow
            key={task.id}
            task={task}
            restaurantTimeZone={restaurantTimeZone}
            locale={locale}
            t={t}
          />
        ))
      )}
    </View>
  );
}

function HomeTaskRow({
  task,
  restaurantTimeZone,
  locale,
  t
}: {
  task: OperationalTodayTask;
  restaurantTimeZone: string;
  locale: Parameters<typeof presentOperationalTodayTask>[0];
  t: Translator;
}) {
  const { formatDueTime } = useLocale();
  const presentation = presentOperationalTodayTask(locale, task);
  const timing = classifyOperationalTodayTaskTiming(task, { restaurantTimeZone });
  // The concept pairs when with who — "Due 8:30 AM · Opening Manager" — so the
  // operator can tell at a glance whether the task is theirs to pick up.
  //
  // Not every task carries an exact instant. When there is no due time, print
  // the role alone rather than padding the line with "No time ·" or "Later ·":
  // a filler word where a time should be reads as missing data, and the bucket
  // is already visible on Today.
  const role = t(taskRoleLabelKey(task.requiredRole));
  const timeLabel = task.dueAt
    ? t("home.tasks.due", { time: formatDueTime(task.dueAt, { timeZone: restaurantTimeZone }) })
    : timing === "overdue" || timing === "due_soon"
      ? t(timingKey(timing))
      : null;
  const subtitle = timeLabel ? `${timeLabel} · ${role}` : role;
  const high = task.priority === "urgent" || task.priority === "high";

  return (
    <OperationalRow
      title={presentation.title}
      subtitle={subtitle}
      icon={taskIcon(task, high ? colors.danger : colors.text)}
      iconTone={high ? "danger" : "brand"}
      badgeLabel={t(high ? "task.badge.high" : "task.badge.normal")}
      badgeTone={high ? "danger" : "neutral"}
      onPress={() => router.push(`/tasks/${task.id}`)}
    />
  );
}

function buildSalesDelta(
  summary: TodayCommandCenterSummary,
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string
): { label: string; trend: "up" | "down" | "flat"; tone: "success" | "danger" | "neutral" } | undefined {
  const currentPoint = summary.salesTrend.at(-1)?.label === summary.operatingDate ? summary.salesTrend.at(-1) : null;
  const previousPoint = currentPoint && summary.salesTrend.length >= 2 ? summary.salesTrend.at(-2) : null;
  if (!currentPoint || !previousPoint || previousPoint.sales <= 0) return undefined;
  const change = Math.round(((currentPoint.sales - previousPoint.sales) / previousPoint.sales) * 100);
  return {
    label: `${change > 0 ? "+" : ""}${formatNumber(change)}%`,
    trend: change > 0 ? "up" : change < 0 ? "down" : "flat",
    tone: change > 0 ? "success" : change < 0 ? "danger" : "neutral"
  };
}

function taskIcon(task: OperationalTodayTask, color: string): ReactNode {
  const props = { size: 18, color, strokeWidth: 2.15 } as const;
  if (task.source.kind === "inventory") return <Package {...props} />;
  if (task.source.kind === "order" || task.source.kind === "recommendation") return <ShoppingCart {...props} />;
  return <Sparkles {...props} />;
}

function timingKey(timing: OperationalTodayTaskTiming): MessageKey {
  if (timing === "overdue") return "relative.overdue";
  if (timing === "due_soon") return "relative.dueNow";
  if (timing === "today") return "relative.today";
  if (timing === "later") return "task.timing.later";
  return "task.timing.noTime";
}

function firstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] ?? "";
}

// The greeting must read in the restaurant's timezone for the same reason the
// activity log does: a manager away from the site would otherwise be greeted
// against their own device clock rather than the service they are running.
// Invalid or Unicode-padded IANA names fail closed in domain instead of
// inventing morning/afternoon/evening via hourInTimeZone's UTC fallback; the
// UI then uses a time-neutral hello rather than crashing Home.
function greetingKeyForRestaurant(timeZone: string): MessageKey {
  try {
    return `home.greeting.${greetingPeriodForNow(timeZone)}`;
  } catch {
    return "home.greeting.hello";
  }
}

function operatingBriefSeenKey(restaurantId: string) {
  return `mise.operating-brief.last-seen.v1:${restaurantId}`;
}

const styles = StyleSheet.create({
  stack: {
    gap: 12
  },
  emptyButton: {
    marginTop: 16
  },
  restaurantChip: {
    alignSelf: "flex-start",
    minHeight: 30,
    maxWidth: "88%",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    // panel (#F7F7F5) is nearly the canvas value, so the chip needs white.
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  restaurantChipText: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: 11,
    lineHeight: 15
  },
  greetingBlock: {
    gap: 2
  },
  greeting: {
    color: colors.text,
    ...conceptTypography.greeting
  },
  greetingSubtext: {
    color: colors.muted,
    ...conceptTypography.subtitle
  },
  demoLabel: {
    color: colors.muted,
    fontFamily: fontFamilies.medium,
    fontSize: 10,
    lineHeight: 13
  },
  metaLine: {
    color: colors.faint,
    fontFamily: fontFamilies.medium,
    fontSize: 9,
    lineHeight: 12
  },
  metricsBlock: {
    gap: 0
  },
  section: {
    gap: 6
  },
  briefCard: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 4
  },
  cardTitle: {
    color: colors.text,
    ...conceptTypography.rowTitle
  },
  cardBody: {
    color: colors.muted,
    ...conceptTypography.caption,
    fontFamily: conceptTypography.body.fontFamily,
    lineHeight: 15
  },
  activityRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  activityTitle: {
    color: colors.text,
    ...conceptTypography.rowTitle
  },
  activitySummary: {
    color: colors.muted,
    ...conceptTypography.subtitle,
    marginTop: 1
  },
  activityTime: {
    width: 44,
    color: colors.muted,
    fontFamily: fontFamilies.semibold,
    fontSize: 10,
    lineHeight: 14
  },
  activityCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  healthSection: {
    gap: 0
  },
  tasksSection: {
    // No rule above the section: the concept separates Home's blocks with
    // whitespace and the section label alone. A divider here added a second
    // separator on top of the stack gap and pushed Top tasks out of the fold.
    gap: 0
  },
  emptyCopy: {
    color: colors.muted,
    ...conceptTypography.body
  },
  approvalNotice: {
    color: colors.muted,
    ...conceptTypography.body
  },
  approvalActions: {
    marginTop: 4
  },
  approvalButton: {
    alignSelf: "flex-start"
  },
  blockerPanel: {
    borderLeftWidth: 3,
    borderLeftColor: colors.caution,
    backgroundColor: colors.cautionSoft,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3
  },
  blockerTitle: {
    color: colors.text,
    ...conceptTypography.caption,
    fontFamily: fontFamilies.semibold
  },
  blockerRow: {
    gap: 2
  },
  blockerText: {
    color: colors.muted,
    ...conceptTypography.caption
  },
  blockerRecovery: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    paddingVertical: 4
  },
  blockerRecoveryText: {
    color: colors.text,
    ...conceptTypography.caption,
    fontFamily: fontFamilies.semibold,
    textDecorationLine: "underline"
  },
  briefingSection: {
    gap: 0
  },
  briefingCard: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 11
  },
  briefingTitle: {
    color: colors.text,
    ...conceptTypography.sectionTitle
  },
  briefingDate: {
    color: colors.faint,
    ...conceptTypography.subtitle,
    marginTop: 1
  },
  // The concept's briefing is ~110pt for three rows. Row copy sits a rung below
  // a list row title — this is a summary, not a set of tappable items — which is
  // what keeps the card from crowding out Inventory health and Top tasks.
  briefingRows: {
    marginTop: 7,
    gap: 5
  },
  briefingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7
  },
  briefingIcon: {
    width: 18,
    height: 18,
    borderRadius: radii.xs,
    alignItems: "center",
    justifyContent: "center"
  },
  briefingRowCopy: {
    flex: 1,
    minWidth: 0
  },
  briefingText: {
    color: colors.text,
    ...conceptTypography.caption
  },
  briefingSub: {
    color: colors.faint,
    ...conceptTypography.micro
  },
  pressed: {
    opacity: 0.72
  }
});
