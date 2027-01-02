import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { ClipboardList, Diff } from "lucide-react-native";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { MotionView } from "../../components/ui/Motion";
import { Screen } from "../../components/ui/Screen";
import { SectionSurface } from "../../components/ui/SectionSurface";
import { RetryNotice, StatusNotice } from "../../components/ui/StatusNotice";
import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import {
  mergeInventoryCountDraftMaps,
  seedInventoryCountDraftMaps,
  summarizeCountSessionProgress
} from "../../services/domain/inventoryCountSessions";
import { normalizeInventoryCountSubtitleRestaurantName } from "../../services/domain/presentationInventoryCountSubtitleRestaurantNameIdentity";
import {
  presentRestaurantScopedHubActionsEditable,
  resolveRestaurantScopedHubLoadState
} from "../../services/presentation/hubLoadState";
import {
  approveInventoryCountSession,
  beginOrResumeInventoryCountSession,
  cancelInventoryCountSession,
  fetchOpenInventoryCountSession,
  saveInventoryCountLines,
  submitInventoryCountSession
} from "../../services/miseService";
import { captureMiseError } from "../../services/telemetry";
import { canApproveInventoryCount, canDraftInventoryCount } from "../../services/tenantAccess";
import type { InventoryCountSessionDetail } from "../../types/mise";

export default function InventoryCountSessionScreen() {
  const { formatNumber, t } = useLocale();
  const { restaurant, memberships } = useMiseSession();
  const canDraft = canDraftInventoryCount(memberships, restaurant?.id ?? "");
  const canApprove = canApproveInventoryCount(memberships, restaurant?.id ?? "");
  // MISE-005WF: pin Inventory Count subtitle restaurant.name to ASCII C.
  // Soft-null / Unicode-padded restaurant names fall through to
  // inventory.count.subtitle without inventing clean restaurant identity from
  // NBSP/em-space padding, and without letting Unicode-only space or empty
  // string bypass that fallback through the prior always-interpolate-name
  // row. Soft-seq stacked on tip Support/Privacy/Memory/Activity/Autonomy/
  // Home greeting invent ownership (#2001 stack). Leave Insights hub
  // subtitle restaurant.name (#1037), inventory hub subtitleRestaurant,
  // Settings profile restaurant name (#1021), Sales Import hero restaurant
  // name (#1022), Today title restaurant-name (#968), branding initials
  // (#967), Settings workspace item.name alone.
  const inventoryCountSubtitleRestaurantName = normalizeInventoryCountSubtitleRestaurantName(
    restaurant?.name
  );
  const [detail, setDetail] = useState<InventoryCountSessionDetail | null>(null);
  const [draftCounts, setDraftCounts] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Restaurant-scoped so a retry never clears hub error before accepted success,
  // and a switch never carries restaurant A's failure into restaurant B.
  const [hubLoadErrorRestaurantId, setHubLoadErrorRestaurantId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadedRestaurantId, setLoadedRestaurantId] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const inFlightLoadRequestIdRef = useRef<number | null>(null);
  const hasSuccessfullyLoadedRef = useRef(false);
  const openSessionIdRef = useRef<string | null>(null);
  const draftCountsRef = useRef(draftCounts);
  const draftNotesRef = useRef(draftNotes);
  const baselineDraftsRef = useRef({ counts: {} as Record<string, string>, notes: {} as Record<string, string> });
  const activeRestaurantIdRef = useRef<string | null>(restaurant?.id ?? null);
  activeRestaurantIdRef.current = restaurant?.id ?? null;
  draftCountsRef.current = draftCounts;
  draftNotesRef.current = draftNotes;

  const applySeededDrafts = useCallback((seeded: { counts: Record<string, string>; notes: Record<string, string> }) => {
    baselineDraftsRef.current = { counts: { ...seeded.counts }, notes: { ...seeded.notes } };
    setDraftCounts(seeded.counts);
    setDraftNotes(seeded.notes);
  }, []);

  const load = useCallback(async () => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    const restaurantId = restaurant.id;
    const requestId = ++requestIdRef.current;
    inFlightLoadRequestIdRef.current = requestId;
    const soft = hasSuccessfullyLoadedRef.current;
    // Soft refresh keeps local drafts; always show loading so the start-session
    // empty state cannot flash while readiness is invalidated.
    setLoading(true);
    if (soft) {
      // Invalidate readiness during soft refresh so mutations stay closed until proof returns.
      setLoadedRestaurantId(null);
    }
    // Do not clear hubLoadErrorRestaurantId here: an in-flight retry must keep the hub
    // unavailable until an accepted success lands (Greptile P1 soft-refresh fail-closed).
    try {
      const open = await fetchOpenInventoryCountSession(restaurantId);
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      setDetail(open);
      const nextSessionId = open?.session.id ?? null;
      if (!open) {
        openSessionIdRef.current = null;
        applySeededDrafts({ counts: {}, notes: {} });
      } else if (nextSessionId !== openSessionIdRef.current) {
        openSessionIdRef.current = nextSessionId;
        applySeededDrafts(seedInventoryCountDraftMaps(open.lines));
      } else {
        const merged = mergeInventoryCountDraftMaps(
          { counts: draftCountsRef.current, notes: draftNotesRef.current },
          baselineDraftsRef.current,
          open.lines
        );
        const seeded = seedInventoryCountDraftMaps(open.lines);
        baselineDraftsRef.current = { counts: { ...seeded.counts }, notes: { ...seeded.notes } };
        setDraftCounts(merged.counts);
        setDraftNotes(merged.notes);
      }
      setLoadedRestaurantId(restaurantId);
      setHubLoadErrorRestaurantId(null);
      hasSuccessfullyLoadedRef.current = true;
    } catch (loadFailure) {
      if (requestId !== requestIdRef.current || activeRestaurantIdRef.current !== restaurantId) return;
      // Fail closed for display/actions, but keep local drafts and prior detail for retry.
      captureMiseError(loadFailure, {
        flow: "inventory-count",
        operation: "load",
        restaurant_id: restaurantId
      });
      setHubLoadErrorRestaurantId(restaurantId);
    } finally {
      if (requestId === requestIdRef.current && activeRestaurantIdRef.current === restaurantId) {
        if (inFlightLoadRequestIdRef.current === requestId) {
          inFlightLoadRequestIdRef.current = null;
        }
        setLoading(false);
      }
    }
  }, [applySeededDrafts, restaurant?.id]);

  useEffect(() => {
    requestIdRef.current += 1;
    inFlightLoadRequestIdRef.current = null;
    hasSuccessfullyLoadedRef.current = false;
    openSessionIdRef.current = null;
    baselineDraftsRef.current = { counts: {}, notes: {} };
    setLoadedRestaurantId(null);
    setDetail(null);
    setDraftCounts({});
    setDraftNotes({});
    setSaving(false);
    setError(null);
    setHubLoadErrorRestaurantId(null);
    setNotice(null);
    setLoading(Boolean(restaurant));
  }, [restaurant?.id]);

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
  const visibleDetail = hubReady ? detail : null;
  const actionsEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canDraft,
    hubReady,
    busy: saving
  });
  const approveEditable = presentRestaurantScopedHubActionsEditable({
    allowed: canApprove,
    hubReady,
    busy: saving
  });

  const progress = useMemo(
    () => summarizeCountSessionProgress(visibleDetail?.lines ?? []),
    [visibleDetail?.lines]
  );

  function claimMutationReadiness(restaurantId: string): boolean {
    if (activeRestaurantIdRef.current !== restaurantId) return false;
    // A soft refresh still in flight owns readiness; mutation results may update
    // local detail/drafts but must not reopen the hub until that load settles.
    if (inFlightLoadRequestIdRef.current != null) return false;
    return true;
  }

  async function startSession() {
    if (!restaurant || !actionsEditable) return;
    const restaurantId = restaurant.id;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const { detail: next, resumed } = await beginOrResumeInventoryCountSession(restaurantId);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setDetail(next);
      if (resumed) {
        // Keep saved line drafts from the already-open session.
        syncDraftsFromDetail(next);
      } else {
        openSessionIdRef.current = next.session.id;
        applySeededDrafts(
          seedInventoryCountDraftMaps(
            next.lines.map((line) => ({ ...line, counted_quantity: null, note: null }))
          )
        );
      }
      if (claimMutationReadiness(restaurantId)) {
        setLoadedRestaurantId(restaurantId);
        setHubLoadErrorRestaurantId(null);
      }
      setNotice(t(resumed ? "inventory.count.resumed" : "inventory.count.started"));
    } catch (caught) {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      const message = caught instanceof Error ? caught.message : "";
      if (/canonical unit/i.test(message)) {
        setError(t("inventory.count.startError"));
      } else {
        setError(t("inventory.count.startErrorGeneric"));
      }
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSaving(false);
    }
  }

  function syncDraftsFromDetail(next: InventoryCountSessionDetail) {
    openSessionIdRef.current = next.session.id;
    applySeededDrafts(seedInventoryCountDraftMaps(next.lines));
  }

  function buildCountLinePayload(
    sessionDetail: InventoryCountSessionDetail,
    requireComplete: boolean
  ) {
    const lines = sessionDetail.lines
      .map((line) => {
        const raw = draftCounts[line.inventory_item_id]?.trim() ?? "";
        if (!raw) return null;
        const countedQuantity = Number(raw);
        if (!Number.isFinite(countedQuantity)) return null;
        const noteRaw = draftNotes[line.inventory_item_id] ?? "";
        if (noteRaw.trim().length > 240) {
          throw new Error(t("inventory.count.noteTooLong"));
        }
        return {
          inventoryItemId: line.inventory_item_id,
          countedQuantity,
          note: noteRaw.trim() || null
        };
      })
      .filter(
        (
          line
        ): line is { inventoryItemId: string; countedQuantity: number; note: string | null } =>
          Boolean(line)
      );
    if (requireComplete && lines.length !== sessionDetail.lines.length) {
      throw new Error(t("inventory.count.incomplete"));
    }
    return lines;
  }

  async function saveProgress() {
    if (!restaurant || !visibleDetail || !actionsEditable) return;
    const restaurantId = restaurant.id;
    let lines: Array<{ inventoryItemId: string; countedQuantity: number; note: string | null }>;
    try {
      lines = buildCountLinePayload(visibleDetail, false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("inventory.count.saveError"));
      return;
    }
    if (lines.length < 1) {
      setError(t("inventory.count.saveEmpty"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const next = await saveInventoryCountLines(restaurantId, visibleDetail.session.id, lines);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setDetail(next);
      syncDraftsFromDetail(next);
      if (claimMutationReadiness(restaurantId)) {
        setLoadedRestaurantId(restaurantId);
        setHubLoadErrorRestaurantId(null);
      }
      setNotice(t("inventory.count.saved"));
    } catch (caught) {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setError(caught instanceof Error ? caught.message : t("inventory.count.saveError"));
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSaving(false);
    }
  }

  async function submitSession() {
    if (!restaurant || !visibleDetail || !actionsEditable) return;
    const restaurantId = restaurant.id;
    setSaving(true);
    setError(null);
    try {
      const lines = buildCountLinePayload(visibleDetail, true);
      await saveInventoryCountLines(restaurantId, visibleDetail.session.id, lines);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      const next = await submitInventoryCountSession(restaurantId, visibleDetail.session.id);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setDetail(next);
      syncDraftsFromDetail(next);
      if (claimMutationReadiness(restaurantId)) {
        setLoadedRestaurantId(restaurantId);
        setHubLoadErrorRestaurantId(null);
      }
      setNotice(t("inventory.count.submitted"));
    } catch (caught) {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setError(caught instanceof Error ? caught.message : t("inventory.count.submitError"));
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSaving(false);
    }
  }

  async function approveSession() {
    if (!restaurant || !visibleDetail || !approveEditable) return;
    const restaurantId = restaurant.id;
    setSaving(true);
    setError(null);
    try {
      const next = await approveInventoryCountSession(restaurantId, visibleDetail.session.id);
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setDetail(next);
      if (claimMutationReadiness(restaurantId)) {
        setLoadedRestaurantId(restaurantId);
        setHubLoadErrorRestaurantId(null);
      }
      setNotice(t("inventory.count.approved"));
    } catch (caught) {
      if (activeRestaurantIdRef.current !== restaurantId) return;
      setError(caught instanceof Error ? caught.message : t("inventory.count.approveError"));
    } finally {
      if (activeRestaurantIdRef.current === restaurantId) setSaving(false);
    }
  }

  function confirmCancel() {
    if (!restaurant || !visibleDetail || !approveEditable) return;
    const restaurantId = restaurant.id;
    const sessionId = visibleDetail.session.id;
    Alert.alert(t("inventory.count.cancelTitle"), t("inventory.count.cancelBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("inventory.count.cancelAction"),
        style: "destructive",
        onPress: () => {
          void (async () => {
            setSaving(true);
            setError(null);
            try {
              const next = await cancelInventoryCountSession(restaurantId, sessionId);
              if (activeRestaurantIdRef.current !== restaurantId) return;
              setDetail(next);
              if (claimMutationReadiness(restaurantId)) {
                setLoadedRestaurantId(restaurantId);
                setHubLoadErrorRestaurantId(null);
              }
              setNotice(t("inventory.count.cancelled"));
            } catch (caught) {
              if (activeRestaurantIdRef.current !== restaurantId) return;
              setError(caught instanceof Error ? caught.message : t("inventory.count.cancelError"));
            } finally {
              if (activeRestaurantIdRef.current === restaurantId) setSaving(false);
            }
          })();
        }
      }
    ]);
  }

  if (!restaurant) {
    return (
      <Screen title={t("inventory.count.title")} subtitle={t("inventory.count.subtitle")}>
        <EmptyState
          title={t("inventory.noWorkspace.title")}
          body={t("inventory.noWorkspace.body")}
          illustration={<ClipboardList size={28} color={colors.faint} strokeWidth={2.25} />}
        />
      </Screen>
    );
  }

  const statusLabel =
    visibleDetail?.session.status === "submitted"
      ? t("inventory.count.status.submitted")
      : visibleDetail?.session.status === "approved"
        ? t("inventory.count.status.approved")
        : visibleDetail?.session.status === "cancelled"
          ? t("inventory.count.status.cancelled")
          : t("inventory.count.status.inProgress");

  return (
    <Screen
      title={t("inventory.count.title")}
      subtitle={
        inventoryCountSubtitleRestaurantName
          ? t("inventory.count.subtitleRestaurant", {
              restaurant: inventoryCountSubtitleRestaurantName
            })
          : t("inventory.count.subtitle")
      }
      loading={loading}
    >
      <View style={styles.stack}>
        {hubLoadError ? (
          <RetryNotice
            title={t("inventory.count.retryTitle")}
            message={t("inventory.count.loadError")}
            onRetry={() => {
              if (loading || inFlightLoadRequestIdRef.current != null) return;
              void load();
            }}
            retryLabel={t("common.retry")}
            accessibilityLabel={t("inventory.count.retryAccessibility")}
          />
        ) : error ? (
          <StatusNotice tone="danger" title={t("inventory.count.retryTitle")} message={error} />
        ) : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {hubLoadError ? null : !visibleDetail ||
        visibleDetail.session.status === "approved" ||
        visibleDetail.session.status === "cancelled" ? (
          <MotionView distance={3} duration={240}>
            <SectionSurface
              title={t("inventory.count.startTitle")}
              subtitle={t("inventory.count.startBody")}
            >
              <Button
                title={t("inventory.count.startAction")}
                onPress={() => void startSession()}
                disabled={!actionsEditable}
                fullWidth
                accessibilityLabel={t("inventory.count.startAccessibility")}
              />
              {!canDraft ? (
                <Text style={styles.help}>{t("inventory.count.staffReadonly")}</Text>
              ) : null}
              <Button
                title={t("inventory.count.backToList")}
                variant="secondary"
                onPress={() => router.replace("/inventory")}
                fullWidth
                style={styles.secondaryAction}
              />
            </SectionSurface>
          </MotionView>
        ) : (
          <>
            <MotionView distance={3} duration={240}>
              <SectionSurface title={t("inventory.count.progressTitle")} subtitle={statusLabel}>
                <Text style={styles.progressCopy}>
                  {t("inventory.count.progressBody", {
                    counted: formatNumber(progress.countedLines),
                    total: formatNumber(progress.totalLines),
                    variance: formatNumber(progress.varianceLines)
                  })}
                </Text>
              </SectionSurface>
            </MotionView>

            <MotionView delay={40} distance={3} duration={240}>
              <SectionSurface
                title={t("inventory.count.linesTitle")}
                subtitle={t("inventory.count.linesSubtitle")}
                padding="none"
              >
                <View style={styles.lineList}>
                  {visibleDetail.lines.map((line, index) => {
                    const countedRaw = draftCounts[line.inventory_item_id] ?? "";
                    const noteRaw = draftNotes[line.inventory_item_id] ?? "";
                    const counted = countedRaw.trim() === "" ? null : Number(countedRaw);
                    const variance =
                      counted == null || !Number.isFinite(counted)
                        ? null
                        : counted - line.system_quantity_at_start;
                    const editable =
                      actionsEditable && visibleDetail.session.status === "in_progress";
                    const showNoteField =
                      editable || noteRaw.trim().length > 0 || (variance != null && variance !== 0);
                    return (
                      <View
                        key={line.id}
                        style={[styles.lineRow, index > 0 ? styles.lineRowDivided : null]}
                      >
                        <View style={styles.lineHeader}>
                          <View style={styles.lineCopy}>
                            <Text style={styles.lineName}>{line.item_name}</Text>
                            <Text style={styles.lineMeta}>
                              {t("inventory.count.systemQty", {
                                quantity: formatNumber(line.system_quantity_at_start),
                                unit: line.unit
                              })}
                            </Text>
                            {variance != null && variance !== 0 ? (
                              <View style={styles.varianceRow}>
                                <Diff size={14} color={colors.accent} strokeWidth={2.25} />
                                <Text style={styles.varianceText}>
                                  {t("inventory.count.variance", {
                                    quantity: formatNumber(variance),
                                    unit: line.unit
                                  })}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <TextInput
                            accessibilityLabel={t("inventory.count.countedAccessibility", {
                              item: line.item_name
                            })}
                            editable={editable}
                            keyboardType="decimal-pad"
                            value={countedRaw}
                            onChangeText={(value) =>
                              setDraftCounts((current) => ({
                                ...current,
                                [line.inventory_item_id]: value
                              }))
                            }
                            placeholder="0"
                            placeholderTextColor={colors.faint}
                            style={styles.countInput}
                          />
                        </View>
                        {showNoteField ? (
                          <TextInput
                            accessibilityLabel={t("inventory.count.noteAccessibility", {
                              item: line.item_name
                            })}
                            editable={editable}
                            value={noteRaw}
                            onChangeText={(value) =>
                              setDraftNotes((current) => ({
                                ...current,
                                [line.inventory_item_id]: value
                              }))
                            }
                            placeholder={t("inventory.count.notePlaceholder")}
                            placeholderTextColor={colors.faint}
                            style={styles.noteInput}
                            multiline
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </SectionSurface>
            </MotionView>

            <View style={styles.actions}>
              {visibleDetail.session.status === "in_progress" && actionsEditable ? (
                <>
                  <Button
                    title={t("inventory.count.saveAction")}
                    onPress={() => void saveProgress()}
                    disabled={saving}
                    fullWidth
                  />
                  <Button
                    title={t("inventory.count.submitAction")}
                    onPress={() => void submitSession()}
                    disabled={saving}
                    fullWidth
                    style={styles.secondaryAction}
                  />
                </>
              ) : null}
              {visibleDetail.session.status === "submitted" && approveEditable ? (
                <Button
                  title={t("inventory.count.approveAction")}
                  onPress={() => void approveSession()}
                  disabled={saving}
                  fullWidth
                />
              ) : null}
              {visibleDetail.session.status === "submitted" && !canApprove ? (
                <Text style={styles.help}>{t("inventory.count.staffAwaitingApproval")}</Text>
              ) : null}
              {approveEditable ? (
                <Button
                  title={t("inventory.count.cancelAction")}
                  variant="secondary"
                  onPress={confirmCancel}
                  disabled={saving}
                  fullWidth
                  style={styles.secondaryAction}
                />
              ) : null}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md
  },
  notice: {
    ...typography.body,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  help: {
    ...typography.caption,
    color: colors.muted,
    marginTop: 10
  },
  progressCopy: {
    ...typography.body,
    color: colors.ink
  },
  lineList: {
    paddingHorizontal: 14,
    paddingBottom: 8
  },
  lineRow: {
    gap: 8,
    paddingVertical: 12
  },
  lineRowDivided: {
    borderTopWidth: 1,
    borderTopColor: colors.border
  },
  lineHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  lineCopy: {
    flex: 1,
    gap: 4
  },
  lineName: {
    ...typography.cardTitle,
    color: colors.ink
  },
  lineMeta: {
    ...typography.caption,
    color: colors.muted
  },
  varianceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  varianceText: {
    ...typography.caption,
    color: colors.accent
  },
  countInput: {
    width: 88,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    ...typography.cardTitle,
    color: colors.ink,
    textAlign: "right"
  },
  noteInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 10,
    ...typography.caption,
    color: colors.ink
  },
  actions: {
    gap: 10
  },
  secondaryAction: {
    marginTop: 0
  }
});
