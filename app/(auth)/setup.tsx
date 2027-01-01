import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle, ChefHat, FileSpreadsheet, Package, Plus, Trash2, Truck } from "lucide-react-native";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Screen } from "../../components/ui/Screen";
import { StatusNotice } from "../../components/ui/StatusNotice";
import {
  SetupAddButton,
  SetupBulletRow,
  SetupChecklistCard,
  SetupImportRow
} from "../../components/ui/SetupChecklist";
import { SetupStepRail, type SetupStepRailItem } from "../../components/ui/SetupStepRail";
import { colors, fontFamilies, icon, iconStroke, radii, spacing, typography } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import type { MessageKey, MessageValues } from "../../i18n/catalog";
import {
  buildSetupDraftReadiness,
  parseSetupPosSalesCsv,
  recipeDraftsToBaselineText,
  type SetupInventoryDraftItem,
  type SetupRecipeDraft,
  type SetupRecipeIngredientDraft,
  type SetupStepId,
  type SetupSupplierDraft
} from "../../services/domain/setupDrafts";
import {
  createDemoSetupStarterDrafts,
  DEMO_DATASET,
  DEMO_SETUP_POS_SALES_PLACEHOLDER,
  isDemoDatasetRestaurantName
} from "../../services/demoData";
import { deleteAccount, saveRestaurantSetup, updateRestaurantProfile } from "../../services/miseService";
import { canUpdateRestaurantProfile } from "../../services/tenantAccess";
import { captureMiseError, trackMiseEvent } from "../../services/telemetry";
import { operatingLimits } from "../../services/miseValidation";
import type { PosProvider } from "../../types/mise";

const posOptions: PosProvider[] = ["Toast", "Square", "Clover", "Lightspeed"];
const orderDays = ["Mon", "Thu", "Fri"];
const stylesOptions = ["Conservative", "Balanced", "Lean"] as const;
const stepOrder: SetupStepId[] = ["profile", "inventory", "recipes", "email"];
type TranslateFunction = (key: MessageKey, values?: MessageValues) => string;

export default function SetupScreen() {
  const { formatList, formatNumber, parseNumber, t } = useLocale();
  const {
    authUser,
    canUseDemoMode,
    continueWithDemo,
    isDemoMode,
    memberships,
    ready,
    restaurant,
    signOut,
    clearSessionAfterAccountDeletion
  } = useMiseSession();
  const isDemoSetup = canUseDemoMode && (!authUser || isDemoMode);
  const hasActiveMembership = memberships.some((membership) => membership.status === "active");
  const canConfigure = Boolean(
    isDemoSetup ||
    (restaurant && canUpdateRestaurantProfile(memberships, restaurant.id))
  );
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState(false);
  const starterDrafts = useMemo(() => createDemoSetupStarterDrafts(), []);
  const submissionLockRef = useRef(false);
  const [activeStep, setActiveStep] = useState<SetupStepId>("profile");
  const [restaurantName, setRestaurantName] = useState(
    isDemoSetup ? DEMO_DATASET.restaurant.name : restaurant?.name ?? ""
  );
  const [cuisineType, setCuisineType] = useState(
    isDemoSetup ? DEMO_DATASET.restaurant.cuisineType : restaurant?.cuisine_type ?? ""
  );
  const [posProvider, setPosProvider] = useState<PosProvider>(DEMO_DATASET.defaultPosProvider);
  const [inventoryItems, setInventoryItems] = useState<SetupInventoryDraftItem[]>(
    isDemoSetup ? starterDrafts.inventoryItems : []
  );
  const [suppliers, setSuppliers] = useState<SetupSupplierDraft[]>(isDemoSetup ? starterDrafts.suppliers : []);
  const [recipes, setRecipes] = useState<SetupRecipeDraft[]>(isDemoSetup ? starterDrafts.recipes : []);
  const [posSalesCsvText, setPosSalesCsvText] = useState("");
  const [selectedDays, setSelectedDays] = useState<string[]>(["Mon", "Thu"]);
  const [orderingStyle, setOrderingStyle] = useState<(typeof stylesOptions)[number]>("Balanced");
  const [readyName, setReadyName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seededSetupKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || submissionLockRef.current || readyName) return;
    const setupKey = isDemoSetup ? "local-demo" : restaurant?.id ?? `new:${authUser?.id ?? "signed-out"}`;
    if (seededSetupKeyRef.current === setupKey) return;
    seededSetupKeyRef.current = setupKey;
    setActiveStep("profile");
    setRestaurantName(isDemoSetup ? DEMO_DATASET.restaurant.name : restaurant?.name ?? "");
    setCuisineType(isDemoSetup ? DEMO_DATASET.restaurant.cuisineType : restaurant?.cuisine_type ?? "");
    setPosProvider(DEMO_DATASET.defaultPosProvider);
    setInventoryItems(isDemoSetup ? starterDrafts.inventoryItems : []);
    setSuppliers(isDemoSetup ? starterDrafts.suppliers : []);
    setRecipes(isDemoSetup ? starterDrafts.recipes : []);
    setPosSalesCsvText("");
    setSelectedDays(["Mon", "Thu"]);
    setOrderingStyle("Balanced");
    setError(null);
  }, [authUser?.id, isDemoSetup, ready, readyName, restaurant?.cuisine_type, restaurant?.id, restaurant?.name, starterDrafts]);

  const posSalesImport = useMemo(() => parseSetupPosSalesCsv(posSalesCsvText), [posSalesCsvText]);

  const readiness = useMemo(
    () =>
      buildSetupDraftReadiness({
        restaurantName,
        cuisineType,
        inventoryItems,
        suppliers,
        recipes,
        posSales: posSalesImport.rows,
        emailConnected: false
      }),
    [cuisineType, inventoryItems, posSalesImport.rows, recipes, restaurantName, suppliers]
  );

  const setupSteps = useMemo(
    () =>
      stepOrder.map((step) => ({
        id: step,
        label: labelForStep(t, step),
        status: activeStep === step ? "active" : readiness[`${step}Ready` as keyof typeof readiness] ? "complete" : "missing"
      })) satisfies SetupStepRailItem[],
    [activeStep, readiness, t]
  );

  async function openDemoKitchen() {
    if (submissionLockRef.current || !canConfigure) return;
    const validationError = validateSetupDrafts({
      restaurantName,
      cuisineType,
      inventoryItems,
      suppliers,
      recipes,
      posSalesCsvText,
      posSalesIssues: posSalesImport.issues.length,
      formatNumber,
      parseNumber,
      t
    });
    if (validationError) {
      setError(validationError.message);
      setActiveStep(validationError.step);
      return;
    }

    submissionLockRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const normalizedInventoryItems = normalizeInventoryDraftNumbers(inventoryItems, parseNumber);
      const normalizedRecipes = normalizeRecipeDraftNumbers(recipes, parseNumber);
      const supplierNames = suppliers.map((supplier) => supplier.name.trim()).filter(Boolean);
      const inventoryItemNames = normalizedInventoryItems.map((item) => item.name.trim()).filter(Boolean);
      const recipeBaselineText = recipeDraftsToBaselineText(normalizedRecipes);
      const posSales = posSalesImport.rows;

      if (isDemoSetup) {
        const useDefaultDemoDataset = isDemoDatasetRestaurantName(restaurantName);
        await continueWithDemo({
          preset: useDefaultDemoDataset ? DEMO_DATASET.id : undefined,
          name: restaurantName,
          cuisine_type: cuisineType,
          posProvider,
          supplierNames,
          inventoryItemNames,
          recipeBaselineText,
          posSales
        });
      } else {
        if (!restaurant) {
          setError(t("setup.error.create"));
          return;
        }
        const operationalProfile = {
          serviceStyle: "fast_casual" as const,
          orderCadence: selectedDays,
          prepWindows: ["Pre-service count", "Post-service review"],
          primarySuppliers: supplierNames,
          inventoryReviewDays: selectedDays,
          notes: [
            `Ordering style: ${orderingStyle}.`,
            recipeBaselineText ? "Recipe baselines provided during onboarding." : "Recipe baselines pending.",
            posSales.length > 0 ? `${posSales.length} POS sales rows imported during setup.` : "POS import pending."
          ].filter(Boolean).join(" ")
        };
        const nextRestaurant = await updateRestaurantProfile(restaurant.id, {
          name: restaurantName,
          cuisine_type: cuisineType,
          operational_profile: operationalProfile,
          service_style: operationalProfile.serviceStyle
        });
        await saveRestaurantSetup(nextRestaurant.id, {
          inventoryItems: normalizedInventoryItems,
          suppliers,
          recipes: normalizedRecipes,
          posSales,
          attachments: []
        });
      }
      trackMiseEvent("setup_completed", {
        mode: isDemoSetup ? "demo" : "tenant",
        inventory_count: inventoryItems.filter((item) => item.name.trim()).length,
        supplier_count: suppliers.filter((supplier) => supplier.name.trim()).length,
        recipe_count: recipes.filter((recipe) => recipe.dishName.trim()).length,
        pos_sales_rows: posSalesImport.rows.length,
        attachment_count: 0
      });
      setReadyName(restaurantName);
    } catch {
      setError(t("setup.error.create"));
    } finally {
      submissionLockRef.current = false;
      setLoading(false);
    }
  }

  function nextStep() {
    if (submissionLockRef.current || loading) return;
    setError(null);
    if (activeStep === "profile" && (!restaurantName.trim() || !cuisineType.trim())) {
      setError(t("setup.error.profileContinue"));
      return;
    }
    const currentIndex = stepOrder.indexOf(activeStep);
    if (currentIndex < stepOrder.length - 1) {
      const next = stepOrder[currentIndex + 1];
      if (next) setActiveStep(next);
      return;
    }
    void openDemoKitchen();
  }

  function selectStep(step: SetupStepId) {
    if (step !== "profile" && (!restaurantName.trim() || !cuisineType.trim())) {
      setActiveStep("profile");
      setError(t("setup.error.profileNavigate"));
      return;
    }
    setError(null);
    setActiveStep(step);
  }

  function toggleDay(day: string) {
    setSelectedDays((current) =>
      current.includes(day) ? current.filter((entry) => entry !== day) : [...current, day]
    );
  }

  if (!ready) {
    return <Screen title={t("setup.title")} subtitle={t("setup.loadingPermissions")} loading />;
  }

  if (!canConfigure) {
    const needsSignIn = !authUser;
    const needsProvisioning = Boolean(authUser && !isDemoSetup && !hasActiveMembership);

    async function handlePendingSignOut() {
      if (signingOut) return;
      setSigningOut(true);
      try {
        await signOut();
        router.replace("/login");
      } catch {
        setSigningOut(false);
      }
    }

    if (needsProvisioning) {
      async function handlePendingDeleteAccount() {
        if (deletingAccount || signingOut) return;
        setDeletingAccount(true);
        setDeleteError(false);
        try {
          await deleteAccount(null);
          try {
            await clearSessionAfterAccountDeletion();
          } catch (clearError) {
            captureMiseError(clearError, {
              flow: "setup",
              operation: "clear_session_after_account_deletion_membershipless"
            });
          }
          router.replace("/login");
        } catch (error) {
          captureMiseError(error, { flow: "setup", operation: "delete_account_membershipless" });
          setDeleteError(true);
          setDeletingAccount(false);
        }
      }

      const confirmWord = t("settings.account.deleteConfirmWord");
      const confirmReady =
        deleteConfirmText.trim().toLowerCase() === confirmWord.toLowerCase();

      return (
        <Screen title={t("setup.title")} subtitle={t("setup.access.pendingSubtitle")}>
          <StatusNotice
            tone="warning"
            title={t("setup.access.pendingTitle")}
            message={t("setup.access.pendingBody")}
          />
          <View style={styles.pendingDeleteZone}>
            <Text style={styles.pendingDeleteTitle}>{t("setup.access.deleteTitle")}</Text>
            <Text style={styles.pendingDeleteBody}>{t("setup.access.deleteBody")}</Text>
            {deleteError ? (
              <StatusNotice
                tone="danger"
                title={t("setup.access.deleteErrorTitle")}
                message={t("setup.access.deleteErrorBody")}
              />
            ) : null}
            {deleteConfirmOpen ? (
              <View style={styles.pendingDeleteConfirm}>
                <StatusNotice
                  tone="danger"
                  title={t("settings.account.deleteWarningTitle")}
                  message={t("setup.access.deleteWarningBody")}
                />
                <Text style={styles.pendingDeleteConfirmLabel}>
                  {t("settings.account.deleteConfirmLabel", { word: confirmWord })}
                </Text>
                <TextInput
                  value={deleteConfirmText}
                  onChangeText={setDeleteConfirmText}
                  accessibilityLabel={t("settings.account.deleteConfirmAccessibility")}
                  accessibilityHint={t("settings.account.deleteConfirmHint", { word: confirmWord })}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!deletingAccount && !signingOut}
                  placeholder={confirmWord}
                  placeholderTextColor={colors.faint}
                  style={styles.pendingDeleteConfirmInput}
                />
                <Button
                  title={t(
                    deletingAccount ? "settings.account.deleting" : "settings.account.deleteConfirm"
                  )}
                  variant="danger"
                  icon={<Trash2 size={icon.row} color={colors.surface} strokeWidth={iconStroke} />}
                  onPress={() => void handlePendingDeleteAccount()}
                  disabled={!confirmReady || deletingAccount || signingOut}
                  fullWidth
                />
                <Button
                  title={t("common.cancel")}
                  variant="ghost"
                  onPress={() => {
                    setDeleteConfirmOpen(false);
                    setDeleteConfirmText("");
                    setDeleteError(false);
                  }}
                  disabled={deletingAccount}
                  fullWidth
                />
              </View>
            ) : (
              <Button
                title={t("setup.access.deleteTitle")}
                accessibilityHint={t("settings.account.deleteOpenHint")}
                variant="secondary"
                icon={<Trash2 size={icon.row} color={colors.danger} strokeWidth={iconStroke} />}
                onPress={() => setDeleteConfirmOpen(true)}
                disabled={deletingAccount || signingOut}
                fullWidth
              />
            )}
          </View>
          <Button
            title={signingOut ? t("setup.access.signingOutAction") : t("setup.access.signOutAction")}
            accessibilityLabel={t("setup.access.signOutAction")}
            accessibilityHint={t("setup.access.signOutHint")}
            accessibilityState={{ disabled: signingOut || deletingAccount, busy: signingOut }}
            onPress={() => void handlePendingSignOut()}
            disabled={signingOut || deletingAccount}
            fullWidth
            style={styles.accessButton}
          />
        </Screen>
      );
    }

    return (
      <Screen
        title={t("setup.title")}
        subtitle={t(needsSignIn ? "setup.access.signInSubtitle" : "setup.access.roleSubtitle")}
      >
        <StatusNotice
          tone="warning"
          title={t(needsSignIn ? "setup.access.signInTitle" : "setup.access.roleTitle")}
          message={t(needsSignIn ? "setup.access.signInBody" : "setup.access.roleBody")}
        />
        <Button
          title={t(needsSignIn ? "setup.access.signInAction" : "setup.access.returnAction")}
          onPress={() => router.replace(needsSignIn ? "/login" : "/today")}
          fullWidth
          style={styles.accessButton}
        />
      </Screen>
    );
  }

  if (readyName) {
    const localizedDays = formatList(selectedDays.map((day) => dayLabel(t, day)));
    const importedRows = posSalesImport.rows.length;
    return (
      <Screen title={t("setup.ready.title")} subtitle={t("setup.ready.subtitle", { restaurant: readyName })}>
        <Card tone="warm">
          <View style={styles.statusRow}>
            <CheckCircle size={icon.emphasis} color={colors.success} strokeWidth={iconStroke} />
            <Text style={styles.status}>
              {isDemoSetup
                ? t("setup.ready.demoStatus", { provider: posProvider })
                : t("setup.ready.hostedStatus")}
            </Text>
          </View>
          <Text style={styles.title}>{t("setup.ready.complete")}</Text>
          <Text style={styles.copy}>{t("setup.ready.body")}</Text>
          <Text style={styles.setupSummary}>
            {t("setup.ready.summary", {
              style: styleLabel(t, orderingStyle),
              days: localizedDays || t("common.notSet")
            })}
            {importedRows > 0
              ? ` ${t(importedRows === 1 ? "setup.ready.imported.one" : "setup.ready.imported.other", {
                  count: formatNumber(importedRows)
                })}`
              : ""}
          </Text>
          <Button title={t("setup.ready.openToday")} onPress={() => router.replace("/today")} fullWidth style={styles.button} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      title={t(isDemoSetup ? "setup.main.demoTitle" : "setup.main.hostedTitle")}
      subtitle={t(isDemoSetup ? "setup.main.demoSubtitle" : "setup.main.hostedSubtitle")}
      keyboardAware
      scroll={false}
      contentStyle={styles.screenContent}
    >
      <View style={styles.setupShell}>
        <ScrollView
          contentContainerStyle={styles.stack}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <SetupStepRail steps={setupSteps} onStepPress={(step) => selectStep(step as SetupStepId)} />

        {activeStep === "profile" ? (
          <SetupChecklistCard
            title={t("setup.step.profile")}
            description={t("setup.profile.description")}
          >
            <Field label={t("setup.profile.restaurantName")} value={restaurantName} onChangeText={setRestaurantName} />
            <Field label={t("setup.profile.cuisine")} value={cuisineType} onChangeText={setCuisineType} />
            {isDemoSetup ? (
              <>
                <Text style={styles.fieldGroupTitle}>{t("setup.profile.demoSource")}</Text>
                <View style={styles.chips}>
                  {posOptions.map((provider) => (
                    <ChoiceChip key={provider} label={provider} selected={provider === posProvider} onPress={() => setPosProvider(provider)} />
                  ))}
                </View>
              </>
            ) : null}
          </SetupChecklistCard>
        ) : null}

        {activeStep === "inventory" ? (
          <>
            <SetupChecklistCard
              title={t("setup.inventory.title")}
              description={t("setup.inventory.description")}
            >
              {inventoryItems.length === 0 ? (
                <>
                  <EmptyState
                    framed
                    title={t("setup.inventory.emptyTitle")}
                    body={t("setup.inventory.emptyBody")}
                    illustration={<Package size={icon.emphasis} color={colors.muted} strokeWidth={iconStroke} />}
                  />
                  <SetupAddButton
                    title={t("setup.inventory.addFirst")}
                    onPress={() => {
                      trackMiseEvent("inventory_item_added", { stage: "setup_first" });
                      setInventoryItems((current) => [...current, createInventoryDraft()]);
                    }}
                  />
                </>
              ) : (
                <>
                  {inventoryItems.map((item) => (
                    <InventoryDraftRow
                      key={item.id}
                      item={item}
                      suppliers={suppliers}
                      onChange={(patch) => updateInventoryItem(item.id, patch, setInventoryItems)}
                      onRemove={() => removeDraft(item.id, setInventoryItems)}
                    />
                  ))}
                  <SetupAddButton
                    title={t("setup.inventory.addAnother")}
                    onPress={() => {
                      trackMiseEvent("inventory_item_added", { stage: "setup_additional" });
                      setInventoryItems((current) => [...current, createInventoryDraft()]);
                    }}
                  />
                </>
              )}
            </SetupChecklistCard>

            <SetupChecklistCard title={t("setup.suppliers.title")} description={t("setup.suppliers.description")}>
              {suppliers.length === 0 ? (
                <EmptyState
                  framed
                  title={t("setup.suppliers.emptyTitle")}
                  body={t("setup.suppliers.emptyBody")}
                  illustration={<Truck size={icon.emphasis} color={colors.muted} strokeWidth={iconStroke} />}
                />
              ) : (
                suppliers.map((supplier) => (
                  <SupplierDraftRow
                    key={supplier.id}
                    supplier={supplier}
                    onChange={(patch) => updateSupplier(supplier.id, patch, setSuppliers)}
                    onRemove={() => removeSupplierDraft(
                      supplier.id,
                      setSuppliers,
                      setInventoryItems
                    )}
                  />
                ))
              )}
            <SetupAddButton title={t("setup.suppliers.add")} onPress={() => setSuppliers((current) => [...current, createSupplierDraft()])} />
            </SetupChecklistCard>
          </>
        ) : null}

        {activeStep === "recipes" ? (
          <SetupChecklistCard
            title={t("setup.recipes.title")}
            description={t("setup.recipes.description")}
          >
            {recipes.length === 0 ? (
              <EmptyState
                framed
                title={t("setup.recipes.emptyTitle")}
                body={t("setup.recipes.emptyBody")}
                illustration={<Package size={icon.emphasis} color={colors.muted} strokeWidth={iconStroke} />}
              />
            ) : (
              recipes.map((recipe) => (
                <RecipeDraftEditor
                  key={recipe.id}
                  recipe={recipe}
                  onChange={(patch) => updateRecipe(recipe.id, patch, setRecipes)}
                  onRemove={() => removeDraft(recipe.id, setRecipes)}
                />
              ))
            )}
            <SetupAddButton
              title={t("setup.recipes.add")}
              onPress={() => {
                trackMiseEvent("recipe_mapped", { stage: "setup_started" });
                setRecipes((current) => [...current, createRecipeDraft()]);
              }}
            />
          </SetupChecklistCard>
        ) : null}

        {activeStep === "email" ? (
          <>
            <SetupChecklistCard title={t("setup.rhythm.title")} description={t("setup.rhythm.description")}>
              <Text style={styles.fieldGroupTitle}>{t("setup.rhythm.days")}</Text>
              <View style={styles.chips}>
                {orderDays.map((day) => (
                  <ChoiceChip key={day} label={dayLabel(t, day)} selected={selectedDays.includes(day)} onPress={() => toggleDay(day)} />
                ))}
              </View>
              <Text style={styles.fieldGroupTitle}>{t("setup.rhythm.style")}</Text>
              <View style={styles.chips}>
                {stylesOptions.map((option) => (
                  <ChoiceChip key={option} label={styleLabel(t, option)} selected={option === orderingStyle} onPress={() => setOrderingStyle(option)} />
                ))}
              </View>
            </SetupChecklistCard>

            <SetupChecklistCard
              title={t("setup.pos.title")}
              description={t("setup.pos.description")}
            >
              <SetupImportRow
                title={t("setup.pos.pasteTitle")}
                detail={t("setup.pos.format")}
                icon={<FileSpreadsheet size={icon.row} color={colors.text} strokeWidth={iconStroke} />}
              />
              <TextInput
                accessibilityLabel={t("setup.pos.accessibility")}
                accessibilityHint={t("setup.pos.hint")}
                value={posSalesCsvText}
                onChangeText={setPosSalesCsvText}
                style={styles.textArea}
                multiline
                textAlignVertical="top"
                placeholder={DEMO_SETUP_POS_SALES_PLACEHOLDER}
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
              />
              {posSalesImport.acceptedRowCount > 0 ? (
                <SetupBulletRow
                  title={t(
                    posSalesImport.acceptedRowCount === 1 ? "setup.pos.ready.one" : "setup.pos.ready.other",
                    { count: formatNumber(posSalesImport.acceptedRowCount) }
                  )}
                  detail={t("setup.pos.readyDetail")}
                  complete
                />
              ) : (
                <SetupBulletRow
                  title={t(isDemoSetup ? "setup.pos.demoAvailable" : "setup.pos.noRows")}
                  detail={t(isDemoSetup ? "setup.pos.demoDetail" : "setup.pos.noRowsDetail")}
                />
              )}
              {posSalesImport.issues.slice(0, 3).map((issue) => (
                <SetupBulletRow
                  key={`${issue.row}_${issue.field}`}
                  title={t("setup.pos.issueTitle", { row: formatNumber(issue.row), field: issue.field })}
                  detail={t("setup.pos.issueDetail")}
                />
              ))}
            </SetupChecklistCard>

          </>
        ) : null}

          {error ? <Text style={styles.error} accessibilityLiveRegion="assertive">{error}</Text> : null}
        </ScrollView>

        <View style={styles.footerPanel}>
          <Button
            title={activeStep === "email"
              ? loading
                ? t("setup.action.starting")
                : t(isDemoSetup ? "setup.action.startDemo" : "setup.action.create")
              : t("setup.action.continue")}
            accessibilityLabel={activeStep === "email"
              ? t(isDemoSetup ? "setup.action.startDemoAccessibility" : "setup.action.createAccessibility")
              : t("setup.action.continueTo", {
                  step: labelForStep(t, stepOrder[stepOrder.indexOf(activeStep) + 1] ?? "email")
                })}
            accessibilityState={{ disabled: loading, busy: loading }}
            onPress={nextStep}
            disabled={loading}
            fullWidth
            style={styles.button}
          />
          {isDemoSetup ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("setup.action.skipAccessibility")}
              accessibilityState={{ disabled: loading, busy: loading }}
              disabled={loading}
              onPress={() => void openDemoKitchen()}
              style={({ pressed }) => [styles.skipButton, loading && styles.disabled, pressed && !loading && styles.pressed]}
            >
              <Text style={styles.skipText}>{t("setup.action.skip")}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

function InventoryDraftRow({
  item,
  suppliers,
  onChange,
  onRemove
}: {
  item: SetupInventoryDraftItem;
  suppliers: SetupSupplierDraft[];
  onChange: (patch: Partial<SetupInventoryDraftItem>) => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  return (
    <View style={styles.draftPanel}>
      <View style={styles.draftHeader}>
        <Package size={icon.row} color={colors.caution} strokeWidth={iconStroke} />
        <TextInput
          accessibilityLabel={t("setup.field.inventoryName")}
          value={item.name}
          onChangeText={(name) => onChange({ name })}
          style={styles.draftTitleInput}
          placeholder={t("setup.field.inventoryPlaceholder")}
          placeholderTextColor={colors.faint}
        />
        <IconPress
          label={t("setup.remove.inventory", { item: item.name || t("setup.fallback.inventory") })}
          onPress={onRemove}
        />
      </View>
      <View style={styles.formGrid}>
        <MiniField label={t("setup.field.onHand")} value={item.quantity} onChangeText={(quantity) => onChange({ quantity })} keyboardType="decimal-pad" />
        <MiniField label={t("setup.field.unit")} value={item.unit} onChangeText={(unit) => onChange({ unit })} />
        <MiniField label={t("setup.field.par")} value={item.parLevel} onChangeText={(parLevel) => onChange({ parLevel })} keyboardType="decimal-pad" />
      </View>
      <View style={styles.supplierChoiceField}>
        <Text style={styles.label}>{t("setup.field.supplier")}</Text>
        {suppliers.length > 0 ? (
          <View style={styles.chips}>
            {suppliers.map((supplier, index) => {
              const label = supplier.name.trim() || t("setup.validation.supplierLabel", { count: String(index + 1) });
              return (
                <ChoiceChip
                  key={supplier.id}
                  label={label}
                  selected={item.supplierId === supplier.id}
                  onPress={() => onChange({ supplierId: supplier.id })}
                />
              );
            })}
          </View>
        ) : (
          <Text style={styles.supplierChoiceHint}>{t("setup.field.addSupplierFirst")}</Text>
        )}
      </View>
    </View>
  );
}

function SupplierDraftRow({
  supplier,
  onChange,
  onRemove
}: {
  supplier: SetupSupplierDraft;
  onChange: (patch: Partial<SetupSupplierDraft>) => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  return (
    <View style={styles.draftPanel}>
      <View style={styles.draftHeader}>
        <Truck size={icon.row} color={colors.success} strokeWidth={iconStroke} />
        <TextInput
          accessibilityLabel={t("setup.field.supplierName")}
          value={supplier.name}
          onChangeText={(name) => onChange({ name })}
          style={styles.draftTitleInput}
          placeholder={t("setup.field.supplierName")}
          placeholderTextColor={colors.faint}
        />
        <IconPress
          label={t("setup.remove.supplier", { supplier: supplier.name || t("setup.fallback.supplier") })}
          onPress={onRemove}
        />
      </View>
      <Field label={t("setup.field.email")} value={supplier.email} onChangeText={(email) => onChange({ email })} compact keyboardType="email-address" />
    </View>
  );
}

function RecipeDraftEditor({
  recipe,
  onChange,
  onRemove
}: {
  recipe: SetupRecipeDraft;
  onChange: (patch: Partial<SetupRecipeDraft>) => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  function updateIngredient(id: string, patch: Partial<SetupRecipeIngredientDraft>) {
    onChange({
      ingredients: recipe.ingredients.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, ...patch } : ingredient
      )
    });
  }

  return (
    <View style={styles.recipePanel}>
      <View style={styles.draftHeader}>
        <ChefHat size={icon.row} color={colors.caution} strokeWidth={iconStroke} />
        <TextInput
          accessibilityLabel={t("setup.field.dishName")}
          value={recipe.dishName}
          onChangeText={(dishName) => onChange({ dishName })}
          style={styles.draftTitleInput}
          placeholder={t("setup.field.dishName")}
          placeholderTextColor={colors.faint}
        />
        <IconPress
          label={t("setup.remove.recipe", { recipe: recipe.dishName || t("setup.fallback.recipe") })}
          onPress={onRemove}
        />
      </View>
      {recipe.ingredients.map((ingredient) => (
        <View key={ingredient.id} style={styles.ingredientRow}>
          <TextInput
            accessibilityLabel={t("setup.field.recipeIngredientAccessibility", {
              recipe: recipe.dishName || t("setup.fallback.recipe")
            })}
            value={ingredient.itemName}
            onChangeText={(itemName) => updateIngredient(ingredient.id, { itemName })}
            style={[styles.ingredientInput, styles.ingredientNameInput]}
            placeholder={t("setup.field.ingredient")}
            placeholderTextColor={colors.faint}
          />
          <TextInput
            accessibilityLabel={t("setup.field.quantityAccessibility", {
              ingredient: ingredient.itemName || t("setup.fallback.ingredient")
            })}
            value={ingredient.quantity}
            onChangeText={(quantity) => updateIngredient(ingredient.id, { quantity })}
            style={styles.ingredientInput}
            placeholder={t("setup.field.quantityShort")}
            placeholderTextColor={colors.faint}
            keyboardType="decimal-pad"
          />
          <TextInput
            accessibilityLabel={t("setup.field.unitAccessibility", {
              ingredient: ingredient.itemName || t("setup.fallback.ingredient")
            })}
            value={ingredient.unit}
            onChangeText={(unit) => updateIngredient(ingredient.id, { unit })}
            style={styles.ingredientInput}
            placeholder={t("setup.field.unit")}
            placeholderTextColor={colors.faint}
          />
        </View>
      ))}
      <Pressable
        accessibilityLabel={t("setup.addIngredientAccessibility", {
          recipe: recipe.dishName || t("setup.fallback.recipe")
        })}
        onPress={() => onChange({ ingredients: [...recipe.ingredients, createRecipeIngredientDraft()] })}
        style={styles.inlineAdd}
        accessibilityRole="button"
      >
        <Plus size={icon.inline} color={colors.accent} strokeWidth={iconStroke} />
        <Text style={styles.inlineAddText}>{t("setup.addIngredient")}</Text>
      </Pressable>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  compact,
  keyboardType
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  compact?: boolean;
  keyboardType?: "default" | "email-address" | "decimal-pad";
}) {
  return (
    <View style={[styles.field, compact && styles.compactField]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        style={styles.input}
        placeholderTextColor={colors.faint}
        keyboardType={keyboardType}
      />
    </View>
  );
}

function MiniField({
  label,
  value,
  onChangeText,
  keyboardType
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "decimal-pad";
}) {
  return (
    <View style={styles.miniField}>
      <Text style={styles.miniLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        style={styles.miniInput}
        placeholderTextColor={colors.faint}
        keyboardType={keyboardType}
      />
    </View>
  );
}

function ChoiceChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selectedChip, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, selected && styles.selectedChipText]}>{label}</Text>
    </Pressable>
  );
}

function IconPress({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} style={styles.iconPress} accessibilityRole="button">
      <Trash2 size={icon.inline} color={colors.faint} strokeWidth={iconStroke} />
    </Pressable>
  );
}

function updateInventoryItem(
  id: string,
  patch: Partial<SetupInventoryDraftItem>,
  setInventoryItems: (update: (current: SetupInventoryDraftItem[]) => SetupInventoryDraftItem[]) => void
) {
  setInventoryItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
}

function updateSupplier(
  id: string,
  patch: Partial<SetupSupplierDraft>,
  setSuppliers: (update: (current: SetupSupplierDraft[]) => SetupSupplierDraft[]) => void
) {
  setSuppliers((current) => current.map((supplier) => (supplier.id === id ? { ...supplier, ...patch } : supplier)));
}

function updateRecipe(
  id: string,
  patch: Partial<SetupRecipeDraft>,
  setRecipes: (update: (current: SetupRecipeDraft[]) => SetupRecipeDraft[]) => void
) {
  setRecipes((current) => current.map((recipe) => (recipe.id === id ? { ...recipe, ...patch } : recipe)));
}

function removeDraft<T extends { id: string }>(
  id: string,
  setter: (update: (current: T[]) => T[]) => void
) {
  setter((current) => current.filter((item) => item.id !== id));
}

function removeSupplierDraft(
  supplierId: string,
  setSuppliers: (update: (current: SetupSupplierDraft[]) => SetupSupplierDraft[]) => void,
  setInventoryItems: (update: (current: SetupInventoryDraftItem[]) => SetupInventoryDraftItem[]) => void
) {
  setSuppliers((current) => current.filter((supplier) => supplier.id !== supplierId));
  setInventoryItems((current) => current.map((item) =>
    item.supplierId === supplierId ? { ...item, supplierId: "" } : item
  ));
}

function createInventoryDraft(): SetupInventoryDraftItem {
  return { id: makeLocalId("inventory"), name: "", quantity: "", unit: "lb", parLevel: "", supplierId: "" };
}

function createSupplierDraft(): SetupSupplierDraft {
  return { id: makeLocalId("supplier"), name: "", email: "" };
}

function createRecipeDraft(): SetupRecipeDraft {
  return { id: makeLocalId("recipe"), dishName: "", ingredients: [createRecipeIngredientDraft()] };
}

function createRecipeIngredientDraft(): SetupRecipeIngredientDraft {
  return { id: makeLocalId("ingredient"), itemName: "", quantity: "", unit: "lb" };
}

function validateSetupDrafts({
  restaurantName,
  cuisineType,
  inventoryItems,
  suppliers,
  recipes,
  posSalesCsvText,
  posSalesIssues,
  formatNumber,
  parseNumber,
  t
}: {
  restaurantName: string;
  cuisineType: string;
  inventoryItems: SetupInventoryDraftItem[];
  suppliers: SetupSupplierDraft[];
  recipes: SetupRecipeDraft[];
  posSalesCsvText: string;
  posSalesIssues: number;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  parseNumber: (value: string) => number | null;
  t: TranslateFunction;
}) {
  if (!restaurantName.trim() || !cuisineType.trim()) {
    return setupValidationFailure("profile", t("setup.validation.profile"));
  }

  for (const [index, item] of inventoryItems.entries()) {
    const hasDraftData = Boolean(
      item.name.trim() || item.quantity.trim() || item.parLevel.trim() || item.supplierId
    );
    if (!hasDraftData) continue;
    const label = item.name.trim() || t("setup.validation.inventoryLabel", { count: formatNumber(index + 1) });
    if (!item.name.trim()) return setupValidationFailure("inventory", t("setup.validation.needsName", { item: label }));
    if (!item.quantity.trim()) return setupValidationFailure("inventory", t("setup.validation.needsQuantity", { item: label }));
    if (!item.unit.trim()) return setupValidationFailure("inventory", t("setup.validation.needsUnit", { item: label }));
    if (!item.supplierId || !suppliers.some((supplier) => supplier.id === item.supplierId && supplier.name.trim())) {
      return setupValidationFailure("inventory", t("setup.validation.inventorySupplier", { item: label }));
    }
    if (!isBoundedSetupNumber(item.quantity, 0, operatingLimits.inventoryQuantity, parseNumber)) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.onHandRange", {
          item: label,
          maximum: formatNumber(operatingLimits.inventoryQuantity)
        })
      );
    }
    if (item.parLevel.trim() && !isBoundedSetupNumber(item.parLevel, 0, operatingLimits.inventoryQuantity, parseNumber)) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.parRange", {
          item: label,
          maximum: formatNumber(operatingLimits.inventoryQuantity)
        })
      );
    }
  }

  const seenSupplierNames = new Set<string>();
  for (const [index, supplier] of suppliers.entries()) {
    const name = supplier.name.trim().replace(/\s+/g, " ");
    const email = supplier.email.trim();
    if (!name && email) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.supplierName", {
          supplier: t("setup.validation.supplierLabel", { count: formatNumber(index + 1) })
        })
      );
    }
    if (name && (name.length > 160 || /[\u0000-\u001f\u007f]/.test(supplier.name))) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.supplierNameInvalid", { supplier: name })
      );
    }
    const normalizedName = name.toLocaleLowerCase("en-US");
    if (normalizedName && seenSupplierNames.has(normalizedName)) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.supplierDuplicate", { supplier: name })
      );
    }
    if (normalizedName) seenSupplierNames.add(normalizedName);
    if (email && !isValidEmail(email)) {
      return setupValidationFailure(
        "inventory",
        t("setup.validation.supplierEmail", {
          supplier: name || t("setup.validation.supplierLabel", { count: formatNumber(index + 1) })
        })
      );
    }
  }

  for (const [recipeIndex, recipe] of recipes.entries()) {
    const startedIngredients = recipe.ingredients.filter(
      (ingredient) => ingredient.itemName.trim() || ingredient.quantity.trim()
    );
    const hasDraftData = Boolean(recipe.dishName.trim() || startedIngredients.length > 0);
    if (!hasDraftData) continue;
    const recipeLabel = recipe.dishName.trim() || t("setup.validation.recipeLabel", { count: formatNumber(recipeIndex + 1) });
    if (!recipe.dishName.trim()) {
      return setupValidationFailure("recipes", t("setup.validation.recipeName", { recipe: recipeLabel }));
    }
    if (startedIngredients.length === 0) {
      return setupValidationFailure("recipes", t("setup.validation.recipeIngredient", { recipe: recipeLabel }));
    }

    for (const [ingredientIndex, ingredient] of startedIngredients.entries()) {
      const ingredientLabel = ingredient.itemName.trim() || t("setup.validation.ingredientLabel", { count: formatNumber(ingredientIndex + 1) });
      if (!ingredient.itemName.trim() || !ingredient.quantity.trim() || !ingredient.unit.trim()) {
        return setupValidationFailure(
          "recipes",
          t("setup.validation.ingredientFields", { recipe: recipeLabel, ingredient: ingredientLabel })
        );
      }
      if (!isBoundedSetupNumber(ingredient.quantity, Number.EPSILON, operatingLimits.recipeQuantityPerSale, parseNumber)) {
        return setupValidationFailure(
          "recipes",
          t("setup.validation.ingredientRange", {
            recipe: recipeLabel,
            ingredient: ingredientLabel,
            maximum: formatNumber(operatingLimits.recipeQuantityPerSale)
          })
        );
      }
    }
  }

  if (posSalesCsvText.trim() && posSalesIssues > 0) {
    return setupValidationFailure(
      "email",
      t(posSalesIssues === 1 ? "setup.validation.posIssues.one" : "setup.validation.posIssues.other", {
        count: formatNumber(posSalesIssues)
      })
    );
  }

  return null;
}

function setupValidationFailure(step: SetupStepId, message: string) {
  return { step, message };
}

function isBoundedSetupNumber(
  value: string,
  minimum: number,
  maximum: number,
  parseNumber: (value: string) => number | null
) {
  const parsed = parseNumber(value);
  return parsed !== null && parsed >= minimum && parsed <= maximum;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function makeLocalId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.round(Math.random() * 10000)}`;
}

function labelForStep(t: TranslateFunction, step: SetupStepId) {
  if (step === "profile") return t("setup.step.profile");
  if (step === "inventory") return t("setup.step.inventory");
  if (step === "recipes") return t("setup.step.recipes");
  return t("setup.step.rhythm");
}

function dayLabel(t: TranslateFunction, day: string) {
  if (day === "Mon") return t("setup.day.mon");
  if (day === "Thu") return t("setup.day.thu");
  if (day === "Fri") return t("setup.day.fri");
  return day;
}

function styleLabel(t: TranslateFunction, style: (typeof stylesOptions)[number]) {
  if (style === "Conservative") return t("setup.style.conservative");
  if (style === "Lean") return t("setup.style.lean");
  return t("setup.style.balanced");
}

function normalizeInventoryDraftNumbers(
  items: SetupInventoryDraftItem[],
  parseNumber: (value: string) => number | null
) {
  return items.map((item) => ({
    ...item,
    quantity: normalizeDraftNumber(item.quantity, parseNumber),
    parLevel: normalizeDraftNumber(item.parLevel, parseNumber)
  }));
}

function normalizeRecipeDraftNumbers(
  recipes: SetupRecipeDraft[],
  parseNumber: (value: string) => number | null
) {
  return recipes.map((recipe) => ({
    ...recipe,
    ingredients: recipe.ingredients.map((ingredient) => ({
      ...ingredient,
      quantity: normalizeDraftNumber(ingredient.quantity, parseNumber)
    }))
  }));
}

function normalizeDraftNumber(value: string, parseNumber: (value: string) => number | null) {
  if (!value.trim()) return "";
  const parsed = parseNumber(value);
  return parsed === null ? value : String(parsed);
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1
  },
  setupShell: {
    flex: 1,
    minHeight: 0
  },
  stack: {
    gap: spacing.md,
    paddingBottom: 12
  },
  readinessList: {
    gap: 0
  },
  title: {
    color: colors.text,
    ...typography.sectionTitle
  },
  copy: {
    color: colors.muted,
    ...typography.body,
    marginTop: 8
  },
  field: {
    marginTop: 2
  },
  compactField: {
    marginTop: 10
  },
  supplierChoiceField: {
    marginTop: 2
  },
  supplierChoiceHint: {
    color: colors.muted,
    ...typography.body
  },
  label: {
    color: colors.text,
    ...typography.caption,
    marginBottom: 7
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 13,
    color: colors.text,
    ...typography.body
  },
  textArea: {
    minHeight: 116,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: colors.text,
    ...typography.body
  },
  fieldGroupTitle: {
    color: colors.text,
    ...typography.caption,
    marginTop: 6
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2
  },
  chip: {
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center"
  },
  selectedChip: {
    backgroundColor: colors.accentDark,
    borderColor: colors.accentDark
  },
  chipText: {
    color: colors.text,
    ...typography.caption
  },
  selectedChipText: {
    color: colors.surface
  },
  draftPanel: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    gap: 9
  },
  recipePanel: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    gap: 9
  },
  draftHeader: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 9
  },
  draftTitleInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    color: colors.text,
    ...typography.cardTitle,
    padding: 0
  },
  iconPress: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center"
  },
  formGrid: {
    flexDirection: "row",
    gap: 8
  },
  miniField: {
    flex: 1,
    minWidth: 0
  },
  miniLabel: {
    color: colors.muted,
    ...typography.caption,
    fontFamily: fontFamilies.medium,
    marginBottom: 5
  },
  miniInput: {
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    ...typography.body,
    paddingHorizontal: 10
  },
  ingredientRow: {
    flexDirection: "row",
    gap: 7
  },
  ingredientInput: {
    flex: 0.72,
    minWidth: 0,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    ...typography.body,
    paddingHorizontal: 10
  },
  ingredientNameInput: {
    flex: 1.55
  },
  inlineAdd: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 7
  },
  inlineAddText: {
    color: colors.accentDark,
    ...typography.caption
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16
  },
  setupSummary: {
    color: colors.text,
    ...typography.body,
    fontFamily: fontFamilies.semibold,
    marginTop: 14
  },
  status: {
    color: colors.text,
    ...typography.caption,
    flex: 1
  },
  error: {
    color: colors.danger,
    ...typography.caption
  },
  button: {
    marginTop: 10
  },
  pendingDeleteZone: {
    marginTop: spacing.md,
    gap: spacing.sm
  },
  pendingDeleteTitle: {
    color: colors.text,
    ...typography.sectionTitle
  },
  pendingDeleteBody: {
    color: colors.muted,
    ...typography.body
  },
  pendingDeleteConfirm: {
    gap: spacing.sm
  },
  pendingDeleteConfirmLabel: {
    color: colors.text,
    ...typography.caption,
    fontFamily: fontFamilies.semibold
  },
  pendingDeleteConfirmInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    color: colors.text,
    ...typography.body,
    paddingHorizontal: 12
  },
  accessButton: {
    marginTop: spacing.md
  },
  footerPanel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 0,
    paddingTop: 10,
    paddingBottom: 4
  },
  skipButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center"
  },
  skipText: {
    color: colors.text,
    ...typography.body
  },
  pressed: {
    opacity: 0.68
  },
  disabled: {
    opacity: 0.48
  }
});
