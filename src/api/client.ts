import { useAuth } from "@clerk/expo";
import Constants from "expo-constants";
import { useEffect, useMemo, useRef } from "react";

function apiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!url)
    throw new Error(
      "Add EXPO_PUBLIC_API_URL to .env.local (see .env.example), then restart Expo.",
    );
  if (!url.includes("://auto")) return url;

  // Expo's dev server address, e.g. "192.168.1.215:8081"; not available in release builds
  const devHost = __DEV__
    ? Constants.expoConfig?.hostUri?.split(":")[0]
    : undefined;
  if (!devHost)
    throw new Error(
      'EXPO_PUBLIC_API_URL uses "auto", which only works in development. Set the real address.',
    );
  return url.replace("://auto", `://${devHost}`);
}

const BASE_URL = apiBaseUrl();

const TIMEOUT_MS = 15_000;

/**
 * A request that didn't succeed. `status` is the HTTP status, or 0 when the backend couldn't be
 * reached (offline, wrong address, timed out). `message` is calm and safe to show.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The backend's own error code, if it sent `{ "code": "…" }` */
    readonly code?: string,
    /** The backend's explanation (plain English, but not in melfi's voice): for logs, not for screens */
    readonly detail?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isOffline() {
    return this.status === 0;
  }
}

type PaymentRequiredListener = () => void;
const paymentRequiredListeners = new Set<PaymentRequiredListener>();

/**
 * Called whenever the server answers 402 (no trial or subscription), so the paywall can take over.
 * Returns a function that stops listening.
 */
export function onPaymentRequired(listener: PaymentRequiredListener) {
  paymentRequiredListeners.add(listener);
  return () => {
    paymentRequiredListeners.delete(listener);
  };
}

/**
 * The backend's error codes that get their own wording. Decide from `code`, not the backend's `message`
 * (its wording may change). Unknown codes fall back to the message for their status.
 */
const messageForCode: Record<string, string> = {
  SLOT_TAKEN: "That time's just gone. Please pick another.",
  ARCHIVED: "That's been removed, so it can't be changed.",
  SCHEDULE_REQUIRED: "Save your usual week first, then you can change a single day.",
  RATE_LIMITED: "That's a lot in a short time. Please wait a minute and try again.",
};

const friendlyMessage = (status: number, code?: string) => {
  if (code && messageForCode[code]) return messageForCode[code];
  if (status === 0)
    return "We couldn't reach melfi. Check your connection and try again.";
  if (status === 401 || status === 403)
    return "Please sign in again to carry on.";
  if (status === 402)
    return "You'll need a subscription or free trial to make changes.";
  if (status === 404) return "We couldn't find that. It may have been removed.";
  if (status === 409)
    return "That was changed somewhere else. Please try again.";
  if (status === 422 || status === 400)
    return "Something in that didn't look quite right. Could you check it?";
  return "Something went wrong on our side. Please try again in a moment.";
};

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type GetToken = () => Promise<string | null>;

async function request<T>(
  getToken: GetToken,
  method: Method,
  path: string,
  body?: unknown,
  /** Statuses the caller expects and handles (e.g. 404 before anything is saved): not logged as problems */
  expected: readonly number[] = [],
): Promise<T> {
  const token = await getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (__DEV__) {
      const reason = controller.signal.aborted
        ? `no answer within ${TIMEOUT_MS / 1000}s`
        : String(e);
      console.warn(
        `[api] ${method} ${path} couldn't reach ${BASE_URL}: ${reason}. ` +
          "Is the backend running, is EXPO_PUBLIC_API_URL this PC's current Wi-Fi address, and is the port allowed through the firewall?",
      );
    }
    throw new ApiError(0, friendlyMessage(0));
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  const data = text ? safeParse(text) : undefined;

  if (!response.ok) {
    const field = (name: string) =>
      data && typeof data === "object" && name in data
        ? String((data as Record<string, unknown>)[name])
        : undefined;
    const code = field("code");
    const error = new ApiError(
      response.status,
      friendlyMessage(response.status, code),
      code,
      field("message"),
    );
    if (__DEV__ && !expected.includes(response.status))
      console.warn(
        `[api] ${method} ${path} → ${response.status}`,
        error.detail ?? "",
      );
    if (response.status === 402)
      paymentRequiredListeners.forEach((listener) => listener());
    throw error;
  }
  return data as T;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export type ApiClient = {
  get: <T>(
    path: string,
    options?: { expected?: readonly number[] },
  ) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  patch: <T>(path: string, body: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
  delete: <T = void>(path: string) => Promise<T>;
};

/**
 * Requests signed with the current Clerk session. Use inside components and providers.
 * The client stays the same between renders, so it's safe in effect dependencies.
 */
export function useApi(): ApiClient {
  const { getToken } = useAuth();
  // @clerk/expo hands out a new getToken on every render; read the latest through a ref instead
  const getTokenRef = useRef(getToken);
  useEffect(() => {
    getTokenRef.current = getToken;
  });

  return useMemo(() => {
    const token = () => getTokenRef.current();
    return {
      get: (path, options) =>
        request(token, "GET", path, undefined, options?.expected),
      post: (path, body) => request(token, "POST", path, body),
      patch: (path, body) => request(token, "PATCH", path, body),
      put: (path, body) => request(token, "PUT", path, body),
      delete: (path) => request(token, "DELETE", path),
    };
  }, []);
}
