import { describe, expect, it, vi } from "vitest";
import { installStaleAssetRecovery } from "./staleAssetRecovery";

function createStorage(initialValue?: string) {
  let value = initialValue ?? null;
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_key: string, nextValue: string) => {
      value = nextValue;
    }),
  };
}

describe("installStaleAssetRecovery", () => {
  it("reloads once when a deployed chunk is no longer available", () => {
    const reload = vi.fn();
    const storage = createStorage();
    const cleanup = installStaleAssetRecovery({
      now: () => 20_000,
      reload,
      storage,
    });
    const event = new Event("vite:preloadError", { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith("buddygym:asset-reload", "20000");
    expect(reload).toHaveBeenCalledOnce();
    cleanup();
  });

  it("does not enter a reload loop", () => {
    const reload = vi.fn();
    const storage = createStorage("15000");
    const cleanup = installStaleAssetRecovery({
      now: () => 20_000,
      reload,
      storage,
    });
    const event = new Event("vite:preloadError", { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    cleanup();
  });
});
