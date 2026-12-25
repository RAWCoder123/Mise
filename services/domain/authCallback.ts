export function isExactAuthCallbackUrl(callbackUrl: string, expectedRedirectUrl: string): boolean {
  try {
    const callback = new URL(callbackUrl);
    const expected = new URL(expectedRedirectUrl);
    return (
      !callback.username &&
      !callback.password &&
      callback.protocol === expected.protocol &&
      callback.host === expected.host &&
      normalizeCallbackPath(callback.pathname) === normalizeCallbackPath(expected.pathname)
    );
  } catch {
    return false;
  }
}

export function assertOAuthCallbackParams(
  params: Readonly<Record<string, string>>,
  errorCode: string | null
): void {
  if (
    errorCode !== null ||
    Object.hasOwn(params, "error") ||
    Object.hasOwn(params, "error_code") ||
    Object.hasOwn(params, "error_description")
  ) {
    throw new Error("OAuth provider rejected the callback.");
  }

  const hasCodeKey = Object.hasOwn(params, "code");
  const hasAccessTokenKey = Object.hasOwn(params, "access_token");
  const hasRefreshTokenKey = Object.hasOwn(params, "refresh_token");
  if (hasCodeKey && (hasAccessTokenKey || hasRefreshTokenKey)) {
    throw new Error("OAuth callback credentials are mixed.");
  }
  if (
    (hasCodeKey && !params.code) ||
    (hasAccessTokenKey !== hasRefreshTokenKey) ||
    (hasAccessTokenKey && (!params.access_token || !params.refresh_token))
  ) {
    throw new Error("OAuth callback credentials are incomplete.");
  }
}

function normalizeCallbackPath(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}
