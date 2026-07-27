import { isIos } from "./telegram";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const VISITS_KEY = "bg.pwa.visits";
const DISMISSED_KEY = "bg.pwa.dismissed";
const REPROMPT_AFTER_MS = 3 * 24 * 60 * 60 * 1000;
const VALUE_EVENT = "buddygym:pwa-value";
const REQUEST_EVENT = "buddygym:pwa-request";
const UPDATE_EVENT = "buddygym:pwa-update";

let installPrompt: InstallPromptEvent | null = null;

export function registerPwa(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    window.dispatchEvent(new Event(VALUE_EVENT));
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    window.dispatchEvent(new Event(VALUE_EVENT));
  });

  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    void navigator.serviceWorker.register("/sw.js").then((registration) => {
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: registration }));
          }
        });
      });
    });
  }
}

export function recordPwaVisit(): number {
  try {
    const visits = Number(localStorage.getItem(VISITS_KEY) ?? "0") + 1;
    localStorage.setItem(VISITS_KEY, String(visits));
    return visits;
  } catch {
    return 1;
  }
}

export function pwaVisits(): number {
  try {
    return Number(localStorage.getItem(VISITS_KEY) ?? "0");
  } catch {
    return 0;
  }
}

export function pwaDismissedRecently(): boolean {
  try {
    const dismissed = Number(localStorage.getItem(DISMISSED_KEY) ?? "0");
    return Date.now() - dismissed < REPROMPT_AFTER_MS;
  } catch {
    return false;
  }
}

export function dismissPwaPrompt(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch {
    return;
  }
}

export function isStandalone(): boolean {
  return (
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function isIosBrowser(): boolean {
  return isIos();
}

export function hasInstallPrompt(): boolean {
  return installPrompt !== null;
}

export async function showInstallPrompt(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!installPrompt) return "unavailable";
  const prompt = installPrompt;
  await prompt.prompt();
  const choice = await prompt.userChoice;
  installPrompt = null;
  return choice.outcome;
}

export function markPwaValue(): void {
  window.dispatchEvent(new Event(VALUE_EVENT));
}

export function requestPwaInstall(): void {
  window.dispatchEvent(new Event(REQUEST_EVENT));
}

export const pwaEvents = {
  value: VALUE_EVENT,
  request: REQUEST_EVENT,
  update: UPDATE_EVENT,
};
