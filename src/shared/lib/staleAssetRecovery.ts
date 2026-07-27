const reloadTimestampKey = "buddygym:asset-reload";
const reloadCooldownMs = 10_000;

type StaleAssetRecoveryOptions = {
  now?: () => number;
  reload?: () => void;
  storage?: Pick<Storage, "getItem" | "setItem">;
  target?: Pick<Window, "addEventListener" | "removeEventListener">;
};

export function installStaleAssetRecovery(options: StaleAssetRecoveryOptions = {}) {
  const now = options.now ?? Date.now;
  const reload = options.reload ?? (() => window.location.reload());
  const storage = options.storage ?? window.sessionStorage;
  const target = options.target ?? window;

  const recover = (event: Event) => {
    const currentTime = now();
    const previousReload = Number(storage.getItem(reloadTimestampKey) ?? 0);
    if (currentTime - previousReload < reloadCooldownMs) {
      return;
    }

    event.preventDefault();
    storage.setItem(reloadTimestampKey, String(currentTime));
    reload();
  };

  target.addEventListener("vite:preloadError", recover);
  return () => target.removeEventListener("vite:preloadError", recover);
}
