import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@/shared/i18n";
import { PwaPrompt } from "./PwaPrompt";

const pwa = vi.hoisted(() => ({
  ios: false,
  visits: 2,
  install: vi.fn(async () => "accepted" as const),
}));
const telegram = vi.hoisted(() => ({ inside: false }));

vi.mock("@/shared/lib/pwa", () => ({
  dismissPwaPrompt: vi.fn(),
  hasInstallPrompt: () => true,
  isIosBrowser: () => pwa.ios,
  isStandalone: () => false,
  pwaDismissedRecently: () => false,
  pwaEvents: {
    value: "buddygym:pwa-value",
    request: "buddygym:pwa-request",
    update: "buddygym:pwa-update",
  },
  recordPwaVisit: () => pwa.visits,
  showInstallPrompt: pwa.install,
}));

vi.mock("@/shared/lib/telegram", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/telegram")>()),
  isInsideTelegram: () => telegram.inside,
}));

afterEach(() => {
  pwa.ios = false;
  pwa.visits = 2;
  pwa.install.mockClear();
  telegram.inside = false;
});

function renderPrompt() {
  render(
    <I18nProvider>
      <PwaPrompt ready />
    </I18nProvider>,
  );
}

test("explains PWA benefits and runs the browser install prompt", async () => {
  renderPrompt();

  expect(await screen.findByText("Standalone window")).toBeInTheDocument();
  expect(screen.getByText("Team push alerts")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Install" }));

  expect(pwa.install).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.queryByText("Standalone window")).not.toBeInTheDocument());
});

test("shows the install prompt on the first eligible visit", async () => {
  pwa.visits = 1;
  renderPrompt();

  expect(await screen.findByText("Standalone window")).toBeInTheDocument();
});

test("shows a two-step iOS installation guide", async () => {
  pwa.ios = true;
  renderPrompt();

  await userEvent.click(await screen.findByRole("button", { name: "Install" }));
  expect(screen.getByText("Tap Share in the browser toolbar")).toBeInTheDocument();
  expect(screen.getByText("Choose Add to Home Screen and confirm")).toBeInTheDocument();
  expect(pwa.install).not.toHaveBeenCalled();
});

test("manual install action opens the native browser prompt directly", async () => {
  pwa.visits = 0;
  renderPrompt();

  act(() => window.dispatchEvent(new Event("buddygym:pwa-request")));

  await waitFor(() => expect(pwa.install).toHaveBeenCalledOnce());
  expect(screen.queryByText("Standalone window")).not.toBeInTheDocument();
});

test("does not interrupt Telegram navigation with an automatic install prompt", async () => {
  telegram.inside = true;
  renderPrompt();

  await waitFor(() => expect(screen.queryByText("Standalone window")).not.toBeInTheDocument());
});
