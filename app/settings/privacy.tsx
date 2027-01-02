import { useMemo, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { router, useNavigation } from "expo-router";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react-native";

import { ActionIcon } from "../../components/ui/ActionIcon";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { IconBadge } from "../../components/ui/IconBadge";
import { Screen } from "../../components/ui/Screen";
import { StatusNotice } from "../../components/ui/StatusNotice";
import { colors, icon, iconStroke, radii, typography } from "../../constants/theme";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import { readPublicAppConfig } from "../../lib/appConfig";
import { normalizePrivacySubtitleRestaurantName } from "../../services/domain/presentationPrivacySubtitleRestaurantNameIdentity";

export default function PrivacySettingsScreen() {
  const navigation = useNavigation();
  const { t } = useLocale();
  const { restaurant, user } = useMiseSession();
  const privacyUrl = useMemo(() => readPublicAppConfig().privacyUrl, []);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const signedIn = Boolean(user);

  function goBack() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    router.replace(signedIn ? "/settings" : "/login");
  }

  async function openPrivacyPolicyUrl() {
    if (opening || !privacyUrl) return;
    setOpening(true);
    setLinkError(null);
    try {
      const canOpen = await Linking.canOpenURL(privacyUrl);
      if (!canOpen) {
        setLinkError(t("privacy.link.unavailable"));
        return;
      }
      await Linking.openURL(privacyUrl);
    } catch {
      setLinkError(t("privacy.link.unavailable"));
    } finally {
      setOpening(false);
    }
  }

  // MISE-005WD: pin Privacy subtitle restaurant.name to ASCII C. Soft-null /
  // Unicode-padded restaurant names fall through to privacy.subtitle without
  // inventing clean restaurant identity from NBSP/em-space padding, and without
  // letting Unicode-only space or empty string bypass that fallback through the
  // prior always-interpolate-name row. Leave support/count subtitleRestaurant,
  // Insights subtitle restaurant.name (MISE-005WC), Support subtitle
  // restaurant.name (#2000 / soft-seq of #1039), Activity subtitle
  // restaurant.name (#1999 / soft-seq of #1041), Memory subtitle restaurant.name
  // (#1998 / soft-seq of #1042), Autonomy subtitle restaurant.name (#1996 /
  // soft-seq of #1043), Settings profile restaurant name (#1021), Sales Import
  // hero restaurant name (#1022), Today title restaurant-name (#968), branding
  // initials (#967), Settings workspace item.name, and Home ApprovalsSection
  // card titles alone.
  const privacySubtitleRestaurantName = normalizePrivacySubtitleRestaurantName(
    restaurant?.name
  );

  return (
    <Screen
      title={t("privacy.title")}
      subtitle={
        signedIn && restaurant && privacySubtitleRestaurantName
          ? t("privacy.subtitleRestaurant", { restaurant: privacySubtitleRestaurantName })
          : t("privacy.subtitle")
      }
      action={
        <ActionIcon
          accessibilityLabel={t(signedIn ? "privacy.backToSettings" : "privacy.backToLogin")}
          onPress={goBack}
        >
          <ArrowLeft size={icon.emphasis} color={colors.accentDark} strokeWidth={iconStroke} />
        </ActionIcon>
      }
    >
      <View style={styles.stack}>
        <StatusNotice tone="caution" title={t("privacy.beta.title")} message={t("privacy.beta.body")} />
        {privacyUrl ? (
          <StatusNotice tone="caution" title={t("privacy.hosting.title")} message={t("privacy.hosting.body")} />
        ) : (
          <StatusNotice
            tone="caution"
            title={t("privacy.missing.title")}
            message={t("privacy.missing.body")}
          />
        )}

        <Card>
          <View style={styles.hero}>
            <IconBadge tone="leaf">
              <ShieldCheck size={icon.emphasis} color={colors.success} strokeWidth={iconStroke} />
            </IconBadge>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>{t("privacy.summary.title")}</Text>
              <Text style={styles.heroBody}>{t("privacy.summary.body")}</Text>
            </View>
          </View>
        </Card>

        <PolicySection title={t("privacy.section.collect")} body={t("privacy.section.collectBody")} />
        <PolicySection title={t("privacy.section.notActive")} body={t("privacy.section.notActiveBody")} />
        <PolicySection title={t("privacy.section.storage")} body={t("privacy.section.storageBody")} />
        <PolicySection title={t("privacy.section.rights")} body={t("privacy.section.rightsBody")} />
        <PolicySection title={t("privacy.section.contact")} body={t("privacy.section.contactBody")} />

        {linkError ? <StatusNotice tone="danger" title={t("privacy.link.errorTitle")} message={linkError} /> : null}

        <Button
          title={t("privacy.action.openPolicyUrl")}
          accessibilityLabel={t("privacy.action.openPolicyUrlAccessibility")}
          accessibilityHint={t("privacy.action.openPolicyUrlHint")}
          icon={<ExternalLink size={icon.row} color={colors.surface} strokeWidth={iconStroke} />}
          onPress={() => void openPrivacyPolicyUrl()}
          disabled={opening || !privacyUrl}
          fullWidth
        />
        <Button
          title={t("privacy.action.openSupport")}
          variant="secondary"
          onPress={() => router.push("/settings/support" as never)}
          fullWidth
        />
        {signedIn ? (
          <Button
            title={t("privacy.action.openExport")}
            variant="ghost"
            onPress={() => router.push("/settings/export" as never)}
            fullWidth
          />
        ) : null}
      </View>
    </Screen>
  );
}

function PolicySection({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  hero: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  heroCopy: { flex: 1, minWidth: 0, gap: 6 },
  heroTitle: {
    color: colors.text,
    fontFamily: typography.families.bold,
    fontSize: 17,
    lineHeight: 22
  },
  heroBody: {
    color: colors.muted,
    fontFamily: typography.families.body,
    fontSize: 14,
    lineHeight: 20
  },
  section: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 14,
    gap: 6
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: typography.families.bold,
    fontSize: 14,
    lineHeight: 18
  },
  sectionBody: {
    color: colors.muted,
    fontFamily: typography.families.body,
    fontSize: 13,
    lineHeight: 19
  }
});
