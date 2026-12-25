import { isExactAuthCallbackUrl } from "../domain/authCallback";

const DEFAULT_AUTH_CALLBACK_TIMEOUT_MS = 15_000;

export interface CompleteOAuthCallbackInput<Session> {
  getCallbackUrl: () => Promise<string | null>;
  expectedRedirectUrl: string;
  createSession: (callbackUrl: string) => Promise<Session | null>;
  timeoutMs?: number;
}

export class AuthCallbackExchangeCoordinator {
  private active: { callbackUrl: string; promise: Promise<unknown> } | null = null;

  run<Session>(callbackUrl: string, exchange: () => Promise<Session>): Promise<Session> {
    if (this.active) {
      if (this.active.callbackUrl === callbackUrl) {
        return this.active.promise as Promise<Session>;
      }
      return Promise.reject(new Error("Another OAuth callback is already in progress."));
    }

    const promise = exchange();
    this.active = { callbackUrl, promise };
    void promise.then(
      () => this.clear(promise),
      () => this.clear(promise)
    );
    return promise;
  }

  private clear(promise: Promise<unknown>) {
    if (this.active?.promise === promise) this.active = null;
  }
}

export async function completeOAuthCallback<Session>(
  input: CompleteOAuthCallbackInput<Session>
): Promise<Session> {
  const timeoutMs = input.timeoutMs ?? DEFAULT_AUTH_CALLBACK_TIMEOUT_MS;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error("OAuth callback timeout must be a positive finite number.");
  }

  let timeout: ReturnType<typeof setTimeout> | null = null;
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      reject(new Error("OAuth callback timed out before a session was established."));
    }, timeoutMs);
  });

  try {
    const callbackUrl = await Promise.race([input.getCallbackUrl(), deadline]);
    if (!callbackUrl || !isExactAuthCallbackUrl(callbackUrl, input.expectedRedirectUrl)) {
      throw new Error("OAuth callback URL is missing or invalid.");
    }

    const session = await Promise.race([input.createSession(callbackUrl), deadline]);
    if (!session) throw new Error("OAuth callback did not establish a session.");
    return session;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
