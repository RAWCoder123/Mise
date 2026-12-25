import { useEffect, useState } from "react";
import * as Linking from "expo-linking";
import { router } from "expo-router";

import { Screen } from "../../components/ui/Screen";
import { StatusNotice } from "../../components/ui/StatusNotice";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import { createSessionFromUrl, isMiseAuthCallbackUrl } from "../../lib/authOAuth";
import { captureMiseError } from "../../services/telemetry";

export default function AuthCallbackScreen() {
  const { t } = useLocale();
  const { ready, restaurant, user } = useMiseSession();
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function complete() {
      try {
        const url =
          typeof window !== "undefined" && typeof window.location?.href === "string"
            ? window.location.href
            : await Linking.getInitialURL();

        if (!url || !isMiseAuthCallbackUrl(url)) throw new Error("OAuth callback URL is missing or invalid.");
        const session = await createSessionFromUrl(url);
        if (!session) throw new Error("OAuth callback did not establish a session.");
      } catch (callbackError) {
        captureMiseError(callbackError, { flow: "oauth", operation: "auth_callback_screen" });
        if (mounted) setError(true);
      }
    }

    void complete();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (restaurant) {
      router.replace("/home");
      return;
    }
    if (user) {
      router.replace("/setup");
    }
  }, [ready, restaurant, user]);

  return (
    <Screen title={t("boot.title")} subtitle={t("boot.subtitle")} loading={!error}>
      {error ? (
        <StatusNotice
          tone="danger"
          title={t("login.error.oauth")}
          actionLabel={t("common.retry")}
          actionAccessibilityLabel={t("common.retry")}
          onAction={() => router.replace("/login")}
        />
      ) : null}
    </Screen>
  );
}
