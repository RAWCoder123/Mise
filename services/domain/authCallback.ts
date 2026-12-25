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

function normalizeCallbackPath(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}
