import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/shared/i18n";
import { Splash } from "./Splash";

function renderSplash(status: "pending" | "ready" | "error") {
  return render(
    <I18nProvider>
      <Splash status={status} onRetry={vi.fn()} />
    </I18nProvider>,
  );
}

test("shows the real sign-in phase while authentication is pending", () => {
  renderSplash("pending");

  expect(screen.getByRole("status")).toHaveTextContent(/Проверяем вход|Checking your sign-in/);
  expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("data-state", "active");
  expect(screen.getAllByRole("listitem")[1]).toHaveAttribute("data-state", "pending");
});

test("shows the app opening phase after authentication succeeds", () => {
  renderSplash("ready");

  expect(screen.getByRole("status")).toHaveTextContent(/Открываем ваши комнаты|Opening your rooms/);
  expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("data-state", "done");
  expect(screen.getAllByRole("listitem")[1]).toHaveAttribute("data-state", "active");
});

test("offers retry when authentication fails", () => {
  const onRetry = vi.fn();
  render(
    <I18nProvider>
      <Splash status="error" onRetry={onRetry} />
    </I18nProvider>,
  );

  expect(screen.getByRole("status")).toHaveTextContent(/Не удалось подключиться|Could not connect/);
  screen.getByRole("button", { name: /Повторить|Retry/ }).click();
  expect(onRetry).toHaveBeenCalledOnce();
});
