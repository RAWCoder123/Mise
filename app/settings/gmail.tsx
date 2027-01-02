import { type SetStateAction, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from "expo-router";
import { ArrowLeft, CheckCircle2, ExternalLink, Mail, RefreshCw, ShieldCheck, Unplug } from "lucide-react-native";
import { AppState, Linking, StyleSheet, Text, View } from "react-native";

import { ActionIcon } from "../../components/ui/ActionIcon";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { IconBadge } from "../../components/ui/IconBadge";
import { Screen } from "../../components/ui/Screen";
import { StatusNotice, type StatusNoticeTone } from "../../components/ui/StatusNotice";
import { colors, icon, iconStroke, spacing, typography } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import { normalizeGmailSenderEmail } from "../../services/domain/presentationGmailSenderEmailIdentity";
import {
  connectRestaurantGmail,
  disconnectRestaurantGmail,
  fetchEmailConnectionState,
  isGmailIntegrationError
} from "../../services/miseService";
import {
  isGmailActionCurrent,
  isGmailReturnReadInFlight,
  parseGmailReturnResult,
  presentGmailNotice,
  releaseGmailReturnRead,
  resolveGmailReturnAuthority,
  resolveGmailReturnVerification,
  retainGmailNoticeAfterLoad,
  runGmailRefresh,
  shouldDeferGmailRead,
  startGmailRead,
  type GmailAction,
  type GmailNoticeScope,
  type GmailReturnResult
} from "../../services/presentation/gmailReturnVerification";
import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../../services/presentation/hubLoadState";
import { canDeleteRestaurantData } from "../../services/tenantAccess";
import { captureMiseError } from "../../services/telemetry";
import type { RestaurantEmailConnection } from "../../types/mise";

type Translate = ReturnType<typeof useLocale>["t"];
type GmailStatusPresentation = RestaurantEmailConnection["status"] | "unavailable";

interface GmailNotice extends GmailNoticeScope {
  tone: StatusNoticeTone;
  title: string;
  message: string;
}

interface PendingGmailReturn {
  result: NonNullable<GmailReturnResult>;
  restaurantId: string;
}

interface GmailReturnClaim {
  value: PendingGmailReturn;
  phase: "pending" | "terminal" | "clearing";
  retired: boolean;
}

export default function GmailConnectionScreen() {
  const navigation = useNavigation();
  const { gmail } = useLocalSearchParams<{ gmail?: string | string[] }>();
  const { formatDate, t } = useLocale();
  const { isDemoMode, memberships, restaurant } = useMiseSession();
  const [connection, setConnection] = useState<RestaurantEmailConnection | null>(null);
  const [loadedRestaurantId, setLoadedRestaurantId] = useState<string | null>(null);
  const [hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<GmailAction | null>(null);
  const [notice, setNotice] = useState<GmailNotice | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pendingGmailReturn, setPendingGmailReturn] = useState<PendingGmailReturn | null>(null);
  // Render-visible mirror of the claim. It outlives the pending return and restaurant switches.
  const [claimedReturnResult, setClaimedReturnResult] = useState<GmailReturnResult>(undefined);
  const gmailReturnParamRef = useRef(gmail);
  const gmailReturnClaimRef = useRef<GmailReturnClaim | null>(null);
  const returnReadGenerationRef = useRef<number | null>(null);
  const returnReadOwnsFocusRef = useRef(false);
  // Loading presentation only. Verification clears `loadedRestaurantId`, not this.
  const presentedRestaurantIdRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const actionLockRef = useRef<GmailAction | null>(null);
  const actionGenerationRef = useRef(0);
  const activeRestaurantIdRef = useRef<string | null>(null);
  const lifecycleRefs = { requestId: requestIdRef, actionLock: actionLockRef, actionGeneration: actionGenerationRef };

  const canManageConnection = canDeleteRestaurantData(memberships, restaurant?.id);

  useLayoutEffect(() => {
    activeRestaurantIdRef.current = restaurant?.id ?? null;
    return () => {
      requestIdRef.current += 1;
      actionGenerationRef.current += 1;
      actionLockRef.current = null;
      activeRestaurantIdRef.current = null;
      returnReadOwnsFocusRef.current = false;
      // Remember the still-present query on a switch, without letting it bind to the next scope.
      if (gmailReturnClaimRef.current) gmailReturnClaimRef.current.retired = true;
    };
  }, [restaurant?.id]);

  useLayoutEffect(() => {
    gmailReturnParamRef.current = gmail;
  }, [gmail]);

  useLayoutEffect(() => {
    const unsubscribeBlur = navigation.addListener("blur", () => {
      returnReadOwnsFocusRef.current = false;
    });
    return () => {
      unsubscribeBlur();
      gmailReturnClaimRef.current = null;
    };
  }, [navigation]);

  const consumeTerminalGmailReturn = useCallback(() => {
    const claim = gmailReturnClaimRef.current;
    // The global router sets params on the focused route, not a background screen.
    if (claim?.phase !== "terminal" || claim.value.result !== gmailReturnParamRef.current || !navigation.isFocused()) return;
    claim.phase = "clearing";
    router.setParams({ gmail: undefined });
  }, [navigation]);

  const load = useCallback(async (
    showLoading = true,
    { ownsGmailReturn = false, refreshGeneration }: { ownsGmailReturn?: boolean; refreshGeneration?: number } = {}
  ) => {
    if (!restaurant || activeRestaurantIdRef.current !== restaurant.id) return;
    const restaurantId = restaurant.id;
    const requestId = startGmailRead(lifecycleRefs, setBusyAction, refreshGeneration);
    if (ownsGmailReturn) returnReadGenerationRef.current = requestId;
    if (showLoading) setLoading(true);
    try {
      const nextConnection = await fetchEmailConnectionState(restaurantId);
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      if (nextConnection && nextConnection.restaurant_id !== restaurantId) {
        throw new Error("Gmail connection did not match the active restaurant.");
      }
      setConnection(nextConnection);
      setLoadedRestaurantId(restaurantId);
      presentedRestaurantIdRef.current = restaurantId;
      // Do not clear the error at the start of a retry: retained authority would reappear mid-read.
      setHubLoadErrorRestaurantId(null);
      setNotice((current) => retainGmailNoticeAfterLoad(current, {
        restaurantId,
        connectionStatus: nextConnection?.status ?? null
      }));
    } catch (loadError) {
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      // Soft-refresh keeps last-known connection in state, but hub readiness
      // fail-closes so the card never presents stale authority as live truth.
      setHubLoadErrorRestaurantId(restaurantId);
      captureMiseError(loadError, {
        flow: "gmail",
        operation: "load",
        restaurant_id: restaurantId
      });
    } finally {
      if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) setLoading(false);
      returnReadGenerationRef.current = releaseGmailReturnRead(returnReadGenerationRef.current, requestId);
    }
  }, [restaurant?.id]);

  useEffect(() => {
    presentedRestaurantIdRef.current = null;
    setConnection(null);
    setLoadedRestaurantId(null);
    setHubLoadErrorRestaurantId(null);
    setBusyAction(null);
    setNotice(null);
    setConfirmDisconnect(false);
    setPendingGmailReturn(null);
    setLoading(Boolean(restaurant));
  }, [restaurant?.id]);

  useFocusEffect(
    useCallback(() => {
      if (shouldDeferGmailRead(
        gmailReturnParamRef.current,
        isGmailReturnReadInFlight(returnReadGenerationRef.current, requestIdRef.current),
        returnReadOwnsFocusRef.current
      )) {
        consumeTerminalGmailReturn();
        return;
      }
      void load(presentedRestaurantIdRef.current !== restaurant?.id);
    }, [consumeTerminalGmailReturn, load, restaurant?.id])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && restaurant && !shouldDeferGmailRead(
        gmailReturnParamRef.current,
        isGmailReturnReadInFlight(returnReadGenerationRef.current, requestIdRef.current)
      )) {
        void load(false);
      }
    });
    return () => subscription.remove();
  }, [load, restaurant?.id]);

  useEffect(() => {
    const result = parseGmailReturnResult(gmail);
    if (!result) {
      gmailReturnClaimRef.current = null;
      setClaimedReturnResult(undefined);
      setPendingGmailReturn(null);
      return;
    }
    if (!restaurant) return;
    const claim = gmailReturnClaimRef.current;
    if (claim?.value.result === result) {
      if (claim.retired || claim.value.restaurantId !== restaurant.id) {
        // The old return is abandoned. Focus still defers to the attached query, so load
        // the new restaurant normally here without presenting a provider outcome for it.
        returnReadOwnsFocusRef.current = navigation.isFocused();
        if (claim.phase !== "clearing") claim.phase = "terminal";
        consumeTerminalGmailReturn();
        void load(true);
      }
      return;
    }
    const pendingReturn = { result, restaurantId: restaurant.id };
    gmailReturnClaimRef.current = { value: pendingReturn, phase: "pending", retired: false };
    // Keep ownership through this focus interval even if Expo initializes its hook
    // after the return read and its query have both settled.
    returnReadOwnsFocusRef.current = navigation.isFocused();
    setNotice(null);
    setClaimedReturnResult(result);
    setPendingGmailReturn(pendingReturn);
    // The return query is not authority: keep the retained read dropped once claimed.
    // An error from an earlier read must not pre-empt this return's own verification.
    if (result === "connected") {
      setLoadedRestaurantId(null);
      setHubLoadErrorRestaurantId(null);
    }
    void load(false, { ownsGmailReturn: true });
  }, [consumeTerminalGmailReturn, gmail, load, navigation, restaurant?.id]);

  function goBackToSettings() {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/settings");
  }

  function isCurrentAction(restaurantId: string, generation: number) {
    return isGmailActionCurrent(
      { restaurantId, generation },
      { restaurantId: activeRestaurantIdRef.current, generation: actionGenerationRef.current }
    );
  }

  function applyConnectionMutation(
    restaurantId: string,
    nextConnection: SetStateAction<RestaurantEmailConnection | null>
  ) {
    // A read started during the mutation may still have the pre-mutation value.
    requestIdRef.current += 1;
    setConnection(nextConnection);
    setLoadedRestaurantId(restaurantId);
    presentedRestaurantIdRef.current = restaurantId;
    setHubLoadErrorRestaurantId(null);
    setLoading(false);

    // The mutation supersedes verification; it isn't a verified return read.
    const claim = gmailReturnClaimRef.current;
    if (claim?.phase === "pending" && claim.value.restaurantId === restaurantId) {
      setPendingGmailReturn(null);
      claim.phase = "terminal";
      consumeTerminalGmailReturn();
    }
  }

  async function connect() {
    if (!restaurant || actionLockRef.current || gmailReturnClaimRef.current?.phase === "pending") return;
    if (!actionsEditable) {
      setNotice({
        restaurantId: restaurant.id,
        tone: "warning",
        title: t("settings.gmail.owner.title"),
        message: t("settings.gmail.owner.body")
      });
      return;
    }
    const restaurantId = restaurant.id;
    const actionGeneration = ++actionGenerationRef.current;
    actionLockRef.current = "connect";
    requestIdRef.current += 1;
    setLoading(false);
    setBusyAction("connect");
    setConfirmDisconnect(false);
    setNotice(null);
    try {
      const result = await connectRestaurantGmail(restaurantId);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      if (result.status === "connected") {
        applyConnectionMutation(restaurantId, result.connection);
        setNotice({
          restaurantId,
          evidence: "connected",
          tone: "success",
          title: t("settings.gmail.demoConnected.title"),
          message: t("settings.gmail.demoConnected.body")
        });
        return;
      }
      const canOpen = await Linking.canOpenURL(result.authorizationUrl);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      if (!canOpen) throw new Error(t("settings.gmail.error.authorization"));
      await Linking.openURL(result.authorizationUrl);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setNotice({
        restaurantId,
        tone: "neutral",
        title: t("settings.gmail.oauth.title"),
        message: t("settings.gmail.oauth.body")
      });
    } catch (connectError) {
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setNotice(gmailErrorNotice(connectError, t("settings.gmail.error.authorization"), t, restaurantId));
    } finally {
      if (isCurrentAction(restaurantId, actionGeneration)) {
        actionLockRef.current = null;
        setBusyAction(null);
      }
    }
  }

  async function disconnect() {
    if (!restaurant || actionLockRef.current || !actionsEditable || gmailReturnClaimRef.current?.phase === "pending") return;
    const restaurantId = restaurant.id;
    const actionGeneration = ++actionGenerationRef.current;
    actionLockRef.current = "disconnect";
    requestIdRef.current += 1;
    setLoading(false);
    setBusyAction("disconnect");
    setNotice(null);
    try {
      await disconnectRestaurantGmail(restaurantId);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      applyConnectionMutation(restaurantId, (current) => current ? {
        ...current,
        status: "not_connected",
        sender_email: null,
        last_verified_at: null,
        updated_at: new Date().toISOString()
      } : null);
      setConfirmDisconnect(false);
      setNotice({
        restaurantId,
        evidence: "not_connected",
        tone: "success",
        title: t("settings.gmail.disconnected.title"),
        message: isDemoMode
          ? t("settings.gmail.disconnected.demoBody")
          : t("settings.gmail.disconnected.liveBody")
      });
    } catch (disconnectError) {
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setNotice(gmailErrorNotice(disconnectError, t("settings.gmail.error.disconnect"), t, restaurantId));
    } finally {
      if (isCurrentAction(restaurantId, actionGeneration)) {
        actionLockRef.current = null;
        setBusyAction(null);
      }
    }
  }

  async function refresh() {
    if (!restaurant) return;
    await runGmailRefresh(lifecycleRefs, setBusyAction, (refreshGeneration) => {
      setNotice(null);
      return load(false, { refreshGeneration });
    });
  }

  const hubLoadError = hubLoadErrorRestaurantId === restaurant?.id;
  const returnQueryResult = restaurant ? parseGmailReturnResult(gmail) : undefined;
  const returnAuthority = resolveGmailReturnAuthority({
    queryResult: returnQueryResult,
    claimedResult: claimedReturnResult,
    pendingResult: pendingGmailReturn?.restaurantId === restaurant?.id ? pendingGmailReturn?.result : undefined,
    loadState: resolveRestaurantScopedHubLoadState({
      restaurantId: restaurant?.id,
      loadedRestaurantId,
      loadError: hubLoadError
    })
  });
  const hubLoadState = returnAuthority.loadState;
  const hubReady = hubLoadState === "ready";
  const hubUnavailable = hubLoadState === "error";
  const mutationAllowed = canManageConnection && hubReady;
  const actionsEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canManageConnection,
    hubReady,
    busy: Boolean(busyAction)
  });
  // Fail closed: never render restaurant connection authority while the hub is
  // error/loading. Soft-refresh may keep `connection` in state for recovery.
  const visibleConnection = hubReady ? connection : null;
  const visibleNotice = presentGmailNotice(notice, {
    restaurantId: restaurant?.id,
    loadState: hubLoadState,
    connectionStatus: visibleConnection?.status ?? null,
    queryResult: returnQueryResult,
    claimedResult: claimedReturnResult
  });
  const status: GmailStatusPresentation = hubUnavailable
    ? "unavailable"
    : (visibleConnection?.status ?? "not_connected");
  const statusPresentation = gmailStatusPresentation(status, t);
  const connectLabel = status === "needs_reauth" || status === "restricted"
    ? t("settings.gmail.action.reconnect")
    : t("settings.gmail.action.connect");
  const senderValue = hubUnavailable
    ? t("settings.gmail.detail.unavailable")
    : // MISE-005VK: pin Settings/Gmail sender_email display fallback to ASCII C.
      // Soft-null / Unicode-padded sender mailboxes fall through to
      // settings.gmail.status.notConnected without inventing a clean mailbox
      // via Unicode trim, and without letting non-nullish Unicode-only space /
      // empty string bypass that intentional localized copy via `??`. Soft-seq
      // preserves tip hub-unavailable / return-verification chrome on this
      // screen. Leave Orders gmail connected-body sender (#candidate), Orders
      // detail email-review headers (#1015), Settings account email (#966), and
      // miseDomain hard-coded "Gmail ready" alone.
      (normalizeGmailSenderEmail(visibleConnection?.sender_email) ||
        t("settings.gmail.status.notConnected"));
  const lastVerifiedValue = hubUnavailable
    ? t("settings.gmail.detail.unavailable")
    : visibleConnection?.last_verified_at
      ? formatDate(visibleConnection.last_verified_at, { dateStyle: "medium", timeStyle: "short" })
      : t("settings.gmail.detail.notVerified");
  const gmailReturnVerification = resolveGmailReturnVerification({
    ...returnAuthority,
    connectionStatus: visibleConnection?.status ?? null
  });

  useEffect(() => {
    const claim = gmailReturnClaimRef.current;
    if (!pendingGmailReturn || claim?.value !== pendingGmailReturn || claim.phase !== "pending" || claim.retired) return;
    // A failed read stays pending so the Retry action can finish verification.
    if (gmailReturnVerification !== "connected" && gmailReturnVerification !== "failed") return;

    const { restaurantId, result } = pendingGmailReturn;
    if (gmailReturnVerification === "connected") {
      setNotice({
        restaurantId,
        evidence: "connected",
        tone: "success",
        title: t("settings.gmail.connected.title"),
        message: t("settings.gmail.connected.body")
      });
    } else if (result === "connected") {
      setNotice({
        restaurantId,
        evidence: "not_connected",
        tone: "warning",
        title: t("settings.gmail.unverified.title"),
        message: t("settings.gmail.unverified.body")
      });
    } else {
      setNotice({
        restaurantId,
        tone: "warning",
        title: t("settings.gmail.failed.title"),
        message: t("settings.gmail.failed.body")
      });
    }
    setPendingGmailReturn(null);
    claim.phase = "terminal";
    consumeTerminalGmailReturn();
  }, [consumeTerminalGmailReturn, gmailReturnVerification, pendingGmailReturn, t]);

  const demoDisclosure = isDemoMode ? (
    <StatusNotice
      title={t("settings.gmail.demo.title")}
      message={t("settings.gmail.demo.body")}
    />
  ) : null;

  return (
    <Screen
      title={t("settings.gmail.title")}
      subtitle={t("settings.gmail.subtitle")}
      loading={(loading || hubLoadState === "loading") && gmailReturnVerification !== "verifying"}
      action={
        <ActionIcon accessibilityLabel={t("settings.gmail.back")} onPress={goBackToSettings}>
          <ArrowLeft size={icon.emphasis} color={colors.text} strokeWidth={iconStroke} />
        </ActionIcon>
      }
    >
      {!restaurant ? (
        <StatusNotice
          tone="warning"
          title={t("settings.gmail.noRestaurant.title")}
          message={t("settings.gmail.noRestaurant.body")}
        />
      ) : gmailReturnVerification === "verifying" ? (
        <View style={styles.stack}>
          {demoDisclosure}
          <StatusNotice
            accessible
            aria-busy
            tone="neutral"
            title={t("settings.gmail.verifying.title")}
            message={t("settings.gmail.verifying.body")}
          />
        </View>
      ) : (
        <View style={styles.stack}>
          {demoDisclosure}

          {!canManageConnection ? (
            <StatusNotice
              title={t("settings.gmail.readOnly.title")}
              message={t("settings.gmail.readOnly.body")}
            />
          ) : null}

          {hubLoadError ? (
            <StatusNotice
              tone="danger"
              title={t("settings.gmail.error.loadTitle")}
              message={t("settings.gmail.error.loadBody")}
              actionLabel={t("common.retry")}
              actionAccessibilityLabel={t("settings.gmail.error.retryAccessibility")}
              onAction={() => void load(true)}
            />
          ) : null}

          {visibleNotice && !hubLoadError ? (
            <StatusNotice tone={visibleNotice.tone} title={visibleNotice.title} message={visibleNotice.message} />
          ) : null}

          <Card>
            <View style={styles.connectionHeader}>
              <IconBadge tone={statusPresentation.iconTone}>
                {status === "connected" ? (
                  <CheckCircle2 size={icon.emphasis} color={colors.success} strokeWidth={iconStroke} />
                ) : (
                  <Mail
                    size={icon.emphasis}
                    color={hubUnavailable ? colors.danger : colors.accent}
                    strokeWidth={iconStroke}
                  />
                )}
              </IconBadge>
              <View style={styles.connectionTitleBlock}>
                <Text style={styles.connectionTitle}>{t("settings.gmail.card.title")}</Text>
                <Text style={styles.connectionSubtitle}>{restaurant.name}</Text>
              </View>
              <Badge label={statusPresentation.label} tone={statusPresentation.badgeTone} />
            </View>

            <View style={styles.detailRows}>
              <ConnectionDetail label={t("settings.gmail.detail.sender")} value={senderValue} />
              <ConnectionDetail
                label={t("settings.gmail.detail.lastVerified")}
                value={lastVerifiedValue}
              />
            </View>

            {mutationAllowed ? (
              <View style={styles.connectionActions}>
                {status === "connected" ? (
                  confirmDisconnect ? (
                    <View style={styles.confirmPanel}>
                      <Text style={styles.confirmTitle}>{t("settings.gmail.confirm.title")}</Text>
                      <Text style={styles.confirmCopy}>{t("settings.gmail.confirm.body")}</Text>
                      <View style={styles.confirmActions}>
                        <Button
                          title={t("common.cancel")}
                          variant="secondary"
                          onPress={() => setConfirmDisconnect(false)}
                          disabled={busyAction !== null}
                          style={styles.confirmButton}
                        />
                        <Button
                          title={busyAction === "disconnect" ? t("settings.gmail.action.disconnecting") : t("settings.gmail.action.confirmDisconnect")}
                          accessibilityLabel={t("settings.gmail.action.confirmDisconnectAccessibility")}
                          variant="danger"
                          icon={<Unplug size={icon.inline} color={colors.surface} strokeWidth={iconStroke} />}
                          onPress={() => void disconnect()}
                          disabled={busyAction !== null}
                          style={styles.confirmButton}
                        />
                      </View>
                    </View>
                  ) : (
                    <Button
                      title={t("settings.gmail.action.disconnect")}
                      variant="secondary"
                      icon={<Unplug size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
                      onPress={() => setConfirmDisconnect(true)}
                      disabled={busyAction !== null}
                      fullWidth
                    />
                  )
                ) : (
                  <Button
                    title={busyAction === "connect" ? t("settings.gmail.action.openingGoogle") : connectLabel}
                    icon={<ExternalLink size={icon.row} color={colors.surface} strokeWidth={iconStroke} />}
                    onPress={() => void connect()}
                    disabled={busyAction !== null}
                    fullWidth
                  />
                )}
              </View>
            ) : null}
          </Card>

          <Card tone="warm">
            <View style={styles.securityHeader}>
              <ShieldCheck size={icon.emphasis} color={colors.text} strokeWidth={iconStroke} />
              <Text style={styles.securityTitle}>{t("settings.gmail.security.title")}</Text>
            </View>
            <Text style={styles.securityCopy}>
              {t("settings.gmail.security.scope")}
            </Text>
            <Text style={styles.securityCopy}>
              {t("settings.gmail.security.private")}
            </Text>
            <Text style={styles.securityCopy}>
              {t("settings.gmail.security.workspace")}
            </Text>
          </Card>

          <Button
            title={busyAction === "refresh" ? t("settings.gmail.action.refreshing") : t("settings.gmail.action.refresh")}
            accessibilityLabel={t("settings.gmail.action.refreshAccessibility")}
            variant="ghost"
            icon={<RefreshCw size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
            onPress={() => void refresh()}
            disabled={busyAction !== null}
            fullWidth
          />
        </View>
      )}
    </Screen>
  );
}

function ConnectionDetail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

function gmailStatusPresentation(status: GmailStatusPresentation, t: Translate): {
  label: string;
  badgeTone: "neutral" | "success" | "warning" | "danger";
  iconTone: "brand" | "leaf" | "warning" | "danger";
} {
  if (status === "unavailable") {
    return { label: t("settings.gmail.status.unavailable"), badgeTone: "danger", iconTone: "danger" };
  }
  if (status === "connected") return { label: t("settings.gmail.status.connected"), badgeTone: "success", iconTone: "leaf" };
  if (status === "needs_reauth") return { label: t("settings.gmail.status.needsReauth"), badgeTone: "warning", iconTone: "warning" };
  if (status === "restricted") return { label: t("settings.gmail.status.restricted"), badgeTone: "danger", iconTone: "danger" };
  return { label: t("settings.gmail.status.notConnected"), badgeTone: "neutral", iconTone: "brand" };
}

function gmailErrorNotice(error: unknown, fallback: string, t: Translate, restaurantId: string): GmailNotice {
  if (!isGmailIntegrationError(error)) {
    return { restaurantId, tone: "danger", title: t("settings.gmail.error.actionTitle"), message: fallback };
  }
  if (error.status === "server_configuration_missing" || error.status === "live_sending_disabled") {
    return { restaurantId, tone: "warning", title: t("settings.gmail.error.notEnabledTitle"), message: fallback };
  }
  if (error.status === "delivery_requires_review" || error.status === "in_progress") {
    return { restaurantId, tone: "warning", title: t("settings.gmail.error.reviewTitle"), message: t("orders.detail.gmail.review") };
  }
  if (error.status === "needs_reauth" || error.status === "gmail_not_connected") {
    return { restaurantId, tone: "warning", title: t("settings.gmail.error.reconnectTitle"), message: t("settings.gmail.failed.body") };
  }
  return { restaurantId, tone: "danger", title: t("settings.gmail.error.actionTitle"), message: fallback };
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
    paddingBottom: spacing.lg
  },
  connectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11
  },
  connectionTitleBlock: {
    flex: 1,
    minWidth: 0
  },
  connectionTitle: {
    color: colors.text,
    ...typography.cardTitle
  },
  connectionSubtitle: {
    color: colors.muted,
    ...typography.caption,
    marginTop: 2
  },
  detailRows: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 14,
    paddingTop: 5
  },
  detailRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14
  },
  detailLabel: {
    color: colors.muted,
    ...typography.caption
  },
  detailValue: {
    flex: 1,
    color: colors.text,
    ...typography.body,
    fontWeight: "700",
    textAlign: "right"
  },
  connectionActions: {
    marginTop: 12
  },
  confirmPanel: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.redBorder,
    backgroundColor: colors.dangerSoft,
    padding: 12
  },
  confirmTitle: {
    color: colors.text,
    ...typography.cardTitle
  },
  confirmCopy: {
    color: colors.muted,
    ...typography.body,
    marginTop: 4
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12
  },
  confirmButton: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8
  },
  securityHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  securityTitle: {
    flex: 1,
    color: colors.text,
    ...typography.cardTitle
  },
  securityCopy: {
    color: colors.muted,
    ...typography.body,
    marginTop: 9
  }
});
