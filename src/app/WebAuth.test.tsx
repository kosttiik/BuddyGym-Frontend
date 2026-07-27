import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@/shared/i18n";
import { WebAuth } from "./WebAuth";

beforeEach(() => {
  vi.stubEnv("VITE_API_MOCK", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test("animates between login and registration content", async () => {
  render(
    <I18nProvider>
      <WebAuth onAuthenticated={vi.fn()} />
    </I18nProvider>,
  );

  await userEvent.click(screen.getByRole("button", { name: "New here? Create an account" }));

  expect(await screen.findByRole("heading", { name: "Train better together" })).toBeInTheDocument();
  expect(screen.getByLabelText("What should we call you?")).toBeInTheDocument();
});

test("mock recovery is a working local link", () => {
  render(
    <I18nProvider>
      <WebAuth onAuthenticated={vi.fn()} />
    </I18nProvider>,
  );

  expect(screen.getByRole("link", { name: /Recover with Telegram/ })).toHaveAttribute(
    "href",
    "/profile?mockRecovery=1",
  );
  expect(screen.getByRole("link", { name: /Recover with Telegram/ })).toHaveAttribute(
    "target",
    "_self",
  );
});

test("switches the login language without reloading", async () => {
  render(
    <I18nProvider>
      <WebAuth onAuthenticated={vi.fn()} />
    </I18nProvider>,
  );

  const language = screen.getByRole("radiogroup", { name: "Language" });
  await userEvent.click(within(language).getByRole("radio", { name: "RU" }));

  expect(screen.getByRole("heading", { name: "С возвращением" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Установите BuddyGym/ })).not.toBeInTheDocument();
});
