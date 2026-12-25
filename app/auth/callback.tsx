import { useEffect, useState } from "react";
import * as Linking from "expo-linking";
import { router } from "expo-router";

import { Screen } from "../../components/ui/Screen";
import { StatusNotice } from "../../components/ui/StatusNotice";
import { useLocale } from "../../contexts/LocaleContext";
import { useMiseSession } from "../../contexts/MiseSessionContext";
import { createSessionFromUrl, getAuthRedirectTo } from "../../lib/authOAuth";
import { completeOAuthCallback } from "../../services/application/authCallback";
import { captureMiseError } from "../../services/telemetry";

type CallbackState = "processing" | "complete" | "error";

export default function AuthCallbackScreen() {
  const { t } = useLocale();
  const { ready, restaurant, user } = useMiseSession();
  const [callbackState, setCallbackState] = useState<CallbackState>("processing");

  useEffect(() => {
    let mounted = true;

    async function complete() {
      try {
        await completeOAuthCallback({
          getCallbackUrl: async () =>
            typeof window !== "undefined" && typeof window.location?.href === "string"
              ? window.location.href
              : Linking.getInitialURL(),
          expectedRedirectUrl: getAuthRedirectTo(),
          createSession: createSessionFromUrl
        });
        if (mounted) setCallbackState("complete");
      } catch (callbackError) {
        captureMiseError(callbackError, { flow: "oauth", operation: "auth_callback_screen" });
        if (mounted) setCallbackState("error");
      }
    }

    void complete();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (callbackState !== "complete" || !ready) return;
    if (restaurant) {
      router.replace("/home");
      return;
    }
    if (user) {
      router.replace("/setup");
    }
  }, [callbackState, ready, restaurant, user]);

  return (
    <Screen title={t("boot.title")} subtitle={t("boot.subtitle")} loading={callbackState !== "error"}>
      {callbackState === "error" ? (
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
