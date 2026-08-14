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

test("keeps the normal splash focused on the brand", () => {
  renderSplash("pending");

  expect(screen.getByRole("img", { name: "BuddyGym" })).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByText(/Проверяем вход|Checking your sign-in/)).not.toBeInTheDocument();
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
