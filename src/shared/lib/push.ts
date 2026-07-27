import { api } from "@/shared/api/client";
import type { AccountState, PushSubscriptionRecord } from "@/shared/api/types";

const SUBSCRIPTION_KEY = "bg.push.subscription";

export type PushSetupErrorCode = "unsupported" | "denied" | "setup";

export class PushSetupError extends Error {
  readonly code: PushSetupErrorCode;

  constructor(code: PushSetupErrorCode, cause?: unknown) {
    super(`push ${code}`, { cause });
    this.name = "PushSetupError";
    this.code = code;
  }
}

function decodeKey(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.padEnd(value.length + ((4 - (value.length % 4)) % 4), "=");
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export async function enablePush(): Promise<AccountState> {
  if (import.meta.env.VITE_API_MOCK === "1") {
    return api.patch<AccountState>("/me/notification-preferences", { push_enabled: true });
  }
  if (
    !("Notification" in window) ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    throw new PushSetupError("unsupported");
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new PushSetupError("denied");
  try {
    const { public_key: publicKey } = await api.get<{ public_key: string }>("/push/public-key");
    const registration = await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeKey(publicKey),
      }));
    const json = subscription.toJSON();
    if (!json.keys?.p256dh || !json.keys.auth) {
      throw new Error("push subscription keys are missing");
    }
    const stored = await api.post<PushSubscriptionRecord>("/me/push-subscriptions", {
      endpoint: subscription.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    });
    localStorage.setItem(SUBSCRIPTION_KEY, stored.id);
    return api.patch<AccountState>("/me/notification-preferences", { push_enabled: true });
  } catch (error) {
    throw new PushSetupError("setup", error);
  }
}

export async function disablePush(): Promise<AccountState> {
  if (import.meta.env.VITE_API_MOCK !== "1" && "serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    await subscription?.unsubscribe();
    const id = localStorage.getItem(SUBSCRIPTION_KEY);
    if (id) await api.del(`/me/push-subscriptions/${id}`).catch(() => {});
    localStorage.removeItem(SUBSCRIPTION_KEY);
  }
  return api.patch<AccountState>("/me/notification-preferences", { push_enabled: false });
}
