import { useCallback, useEffect, useRef, useState } from "react";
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
import {
  connectRestaurantGmail,
  disconnectRestaurantGmail,
  fetchEmailConnectionState,
  isGmailIntegrationError
} from "../../services/miseService";
import {
  hasUnprocessedGmailReturn,
  isGmailActionCurrent,
  resolveGmailReturnVerification,
  retainGmailNoticeAfterLoad,
  type GmailReturnResult
} from "../../services/presentation/gmailReturnVerification";
import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../../services/presentation/hubLoadState";
import { canDeleteRestaurantData } from "../../services/tenantAccess";
import { captureMiseError } from "../../services/telemetry";
import type { RestaurantEmailConnection } from "../../types/mise";

type GmailAction = "connect" | "disconnect" | "refresh";
type Translate = ReturnType<typeof useLocale>["t"];
type GmailStatusPresentation = RestaurantEmailConnection["status"] | "unavailable";

interface GmailNotice {
  tone: StatusNoticeTone;
  title: string;
  message: string;
  /** Set only when an accepted read proved this restaurant's Gmail is connected. */
  verifiedRestaurantId?: string;
}

export default function GmailConnectionScreen() {
  const navigation = useNavigation();
  const { gmail } = useLocalSearchParams<{ gmail?: string }>();
  const { formatDate, t } = useLocale();
  const { isDemoMode, memberships, restaurant } = useMiseSession();
  const [connection, setConnection] = useState<RestaurantEmailConnection | null>(null);
  const [loadedRestaurantId, setLoadedRestaurantId] = useState<string | null>(null);
  const [hubLoadError, setHubLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<GmailAction | null>(null);
  const [notice, setNotice] = useState<GmailNotice | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pendingGmailReturn, setPendingGmailReturn] = useState<{
    result: GmailReturnResult;
    restaurantId: string;
  } | null>(null);
  const processedGmailReturnRef = useRef<GmailReturnResult>(undefined);
  const gmailReturnParamRef = useRef(gmail);
  gmailReturnParamRef.current = gmail;
  // Loading presentation only. Verification clears `loadedRestaurantId`, not this.
  const presentedRestaurantIdRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const actionLockRef = useRef(false);
  const actionGenerationRef = useRef(0);
  const activeRestaurantIdRef = useRef<string | null>(restaurant?.id ?? null);
  activeRestaurantIdRef.current = restaurant?.id ?? null;

  const canManageConnection = canDeleteRestaurantData(memberships, restaurant?.id);

  const load = useCallback(async (showLoading = true) => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    const restaurantId = restaurant.id;
    const requestId = ++requestIdRef.current;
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
      // Cleared only here: clearing on retry would expose retained authority mid-read.
      setHubLoadError(false);
      setNotice((current) => retainGmailNoticeAfterLoad(current, {
        restaurantId,
        connectionStatus: nextConnection?.status ?? null
      }));
    } catch (loadError) {
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      // Soft-refresh keeps last-known connection in state, but hub readiness
      // fail-closes so the card never presents stale authority as live truth.
      setHubLoadError(true);
      captureMiseError(loadError, {
        flow: "gmail",
        operation: "load",
        restaurant_id: restaurantId
      });
    } finally {
      if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) setLoading(false);
    }
  }, [restaurant?.id]);

  useEffect(() => {
    requestIdRef.current += 1;
    actionGenerationRef.current += 1;
    actionLockRef.current = false;
    presentedRestaurantIdRef.current = null;
    setConnection(null);
    setLoadedRestaurantId(null);
    setHubLoadError(false);
    setBusyAction(null);
    setNotice(null);
    setConfirmDisconnect(false);
    setPendingGmailReturn(null);
    setLoading(Boolean(restaurant));
  }, [restaurant?.id]);

  useFocusEffect(
    useCallback(() => {
      if (hasUnprocessedGmailReturn(gmailReturnParamRef.current, processedGmailReturnRef.current)) return;
      void load(presentedRestaurantIdRef.current !== restaurant?.id);
    }, [load, restaurant?.id])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && restaurant) void load(false);
    });
    return () => subscription.remove();
  }, [load, restaurant?.id]);

  useEffect(() => {
    if (!restaurant) return;
    if (gmail !== "connected" && gmail !== "connection_failed") return;
    if (processedGmailReturnRef.current === gmail) return;
    processedGmailReturnRef.current = gmail;
    setNotice(null);
    setPendingGmailReturn({ result: gmail, restaurantId: restaurant.id });
    // The return query is not authority: drop the retained read before the next render.
    if (gmail === "connected") setLoadedRestaurantId(null);
    void load(false);
  }, [gmail, load, restaurant?.id]);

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

  async function connect() {
    if (!restaurant || actionLockRef.current) return;
    if (!actionsEditable) {
      setNotice({
        tone: "warning",
        title: t("settings.gmail.owner.title"),
        message: t("settings.gmail.owner.body")
      });
      return;
    }
    const restaurantId = restaurant.id;
    const actionGeneration = ++actionGenerationRef.current;
    actionLockRef.current = true;
    setBusyAction("connect");
    setConfirmDisconnect(false);
    setNotice(null);
    try {
      const result = await connectRestaurantGmail(restaurantId);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      if (result.status === "connected") {
        setConnection(result.connection);
        setLoadedRestaurantId(restaurantId);
        setNotice({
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
        tone: "neutral",
        title: t("settings.gmail.oauth.title"),
        message: t("settings.gmail.oauth.body")
      });
    } catch (connectError) {
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setNotice(gmailErrorNotice(connectError, t("settings.gmail.error.authorization"), t));
    } finally {
      if (isCurrentAction(restaurantId, actionGeneration)) {
        actionLockRef.current = false;
        setBusyAction(null);
      }
    }
  }

  async function disconnect() {
    if (!restaurant || actionLockRef.current || !actionsEditable) return;
    const restaurantId = restaurant.id;
    const actionGeneration = ++actionGenerationRef.current;
    actionLockRef.current = true;
    setBusyAction("disconnect");
    setNotice(null);
    try {
      await disconnectRestaurantGmail(restaurantId);
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setConnection((current) => current ? {
        ...current,
        status: "not_connected",
        sender_email: null,
        last_verified_at: null,
        updated_at: new Date().toISOString()
      } : null);
      setConfirmDisconnect(false);
      setNotice({
        tone: "success",
        title: t("settings.gmail.disconnected.title"),
        message: isDemoMode
          ? t("settings.gmail.disconnected.demoBody")
          : t("settings.gmail.disconnected.liveBody")
      });
    } catch (disconnectError) {
      if (!isCurrentAction(restaurantId, actionGeneration)) return;
      setNotice(gmailErrorNotice(disconnectError, t("settings.gmail.error.disconnect"), t));
    } finally {
      if (isCurrentAction(restaurantId, actionGeneration)) {
        actionLockRef.current = false;
        setBusyAction(null);
      }
    }
  }

  async function refresh() {
    if (!restaurant || actionLockRef.current) return;
    const restaurantId = restaurant.id;
    const actionGeneration = ++actionGenerationRef.current;
    actionLockRef.current = true;
    setBusyAction("refresh");
    setNotice(null);
    try {
      await load(false);
    } finally {
      if (isCurrentAction(restaurantId, actionGeneration)) {
        actionLockRef.current = false;
        setBusyAction(null);
      }
    }
  }

  const hubLoadState = resolveRestaurantScopedHubLoadState({
    restaurantId: restaurant?.id,
    loadedRestaurantId,
    loadError: hubLoadError
  });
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
  const status: GmailStatusPresentation = hubUnavailable
    ? "unavailable"
    : (visibleConnection?.status ?? "not_connected");
  const statusPresentation = gmailStatusPresentation(status, t);
  const connectLabel = status === "needs_reauth" || status === "restricted"
    ? t("settings.gmail.action.reconnect")
    : t("settings.gmail.action.connect");
  const senderValue = hubUnavailable
    ? t("settings.gmail.detail.unavailable")
    : (visibleConnection?.sender_email ?? t("settings.gmail.status.notConnected"));
  const lastVerifiedValue = hubUnavailable
    ? t("settings.gmail.detail.unavailable")
    : visibleConnection?.last_verified_at
      ? formatDate(visibleConnection.last_verified_at, { dateStyle: "medium", timeStyle: "short" })
      : t("settings.gmail.detail.notVerified");
  const gmailReturnVerification = resolveGmailReturnVerification({
    result: pendingGmailReturn?.restaurantId === restaurant?.id ? pendingGmailReturn?.result : undefined,
    loadState: hubLoadState,
    connectionStatus: visibleConnection?.status ?? null
  });

  useEffect(() => {
    // A failed read stays pending so the Retry action can finish verification.
    if (gmailReturnVerification === "load_error") return;
    if (gmailReturnVerification === "connected") {
      setNotice({
        tone: "success",
        title: t("settings.gmail.connected.title"),
        message: t("settings.gmail.connected.body"),
        verifiedRestaurantId: pendingGmailReturn?.restaurantId
      });
    } else if (gmailReturnVerification === "failed" && pendingGmailReturn?.result === "connected") {
      setNotice({
        tone: "warning",
        title: t("settings.gmail.unverified.title"),
        message: t("settings.gmail.unverified.body")
      });
    } else if (gmailReturnVerification === "failed") {
      setNotice({
        tone: "warning",
        title: t("settings.gmail.failed.title"),
        message: t("settings.gmail.failed.body")
      });
    } else {
      return;
    }
    setPendingGmailReturn(null);
  }, [gmailReturnVerification, pendingGmailReturn?.restaurantId, pendingGmailReturn?.result, t]);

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
      loading={loading && gmailReturnVerification !== "verifying"}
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

          {notice && !hubLoadError ? (
            <StatusNotice tone={notice.tone} title={notice.title} message={notice.message} />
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

function gmailErrorNotice(error: unknown, fallback: string, t: Translate): GmailNotice {
  if (!isGmailIntegrationError(error)) {
    return { tone: "danger", title: t("settings.gmail.error.actionTitle"), message: fallback };
  }
  if (error.status === "server_configuration_missing" || error.status === "live_sending_disabled") {
    return { tone: "warning", title: t("settings.gmail.error.notEnabledTitle"), message: fallback };
  }
  if (error.status === "delivery_requires_review" || error.status === "in_progress") {
    return { tone: "warning", title: t("settings.gmail.error.reviewTitle"), message: t("orders.detail.gmail.review") };
  }
  if (error.status === "needs_reauth" || error.status === "gmail_not_connected") {
    return { tone: "warning", title: t("settings.gmail.error.reconnectTitle"), message: t("settings.gmail.failed.body") };
  }
  return { tone: "danger", title: t("settings.gmail.error.actionTitle"), message: fallback };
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
