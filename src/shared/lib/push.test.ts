import { enablePush, type PushSetupError } from "./push";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("reports unsupported push before requesting permission", async () => {
  vi.stubGlobal("navigator", {});

  await expect(enablePush()).rejects.toEqual(
    expect.objectContaining<Partial<PushSetupError>>({ code: "unsupported" }),
  );
});

test("reports a denied browser permission separately from setup failures", async () => {
  vi.stubGlobal("navigator", { serviceWorker: {} });
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", {
    requestPermission: vi.fn().mockResolvedValue("denied"),
  });

  await expect(enablePush()).rejects.toEqual(
    expect.objectContaining<Partial<PushSetupError>>({ code: "denied" }),
  );
});
