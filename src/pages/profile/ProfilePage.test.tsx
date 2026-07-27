import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { resetDb } from "@/mocks/handlers";
import { server } from "@/mocks/node";
import { setToken } from "@/shared/api/client";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  vi.unstubAllEnvs();
  server.resetHandlers();
  resetDb();
  setToken(null);
  try {
    window.localStorage.clear();
  } catch {
    /* localStorage may be missing in the test environment */
  }
});
afterAll(() => server.close());

function openProfile() {
  window.history.replaceState(null, "", "/profile");
  render(<App />);
}

test("a member with no status is offered to write one, and a preset saves it", async () => {
  openProfile();

  await userEvent.click(await screen.findByText("Add a status", {}, { timeout: 4000 }));
  await userEvent.click(await screen.findByRole("button", { name: /Bulking/ }));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Bulking")).toBeInTheDocument();
  expect(screen.queryByText("Add a status")).not.toBeInTheDocument();
});

/* The rank is derived from workouts: the profile must not offer it as something to pick. */
test("the derived rank still shows next to the name", async () => {
  openProfile();
  expect(await screen.findByText("Athlete", {}, { timeout: 4000 })).toBeInTheDocument();
});

test("the tour reopens from the profile", async () => {
  openProfile();

  await userEvent.click(
    await screen.findByRole("button", { name: "Show the tour again" }, { timeout: 4000 }),
  );

  expect(await screen.findByText("Welcome to BuddyGym")).toBeInTheDocument();
});

test("profile settings open from the top bar", async () => {
  openProfile();

  const account = await screen.findByRole(
    "button",
    { name: "Profile settings" },
    { timeout: 4000 },
  );
  await userEvent.click(account);
  expect(await screen.findByRole("dialog", { name: "Account and app" })).toHaveAttribute(
    "data-scrollable",
    "true",
  );
  expect(screen.getByLabelText("New password")).toHaveAttribute("minlength", "8");
});

test("mock Telegram recovery opens the password settings", async () => {
  vi.stubEnv("VITE_API_MOCK", "1");
  window.history.replaceState(null, "", "/profile?mockRecovery=1");
  render(<App />);

  expect(
    await screen.findByText(
      "Telegram verified your identity. Set a new password for website access.",
      {},
      { timeout: 4000 },
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole("dialog", { name: "Account and app" })).toBeInTheDocument();
});

test("notification switches animate after the API confirms the change", async () => {
  openProfile();
  await userEvent.click(
    await screen.findByRole("button", { name: "Profile settings" }, { timeout: 4000 }),
  );

  const telegram = screen.getByRole("switch", { name: "Telegram notifications" });
  expect(telegram).toHaveAttribute("aria-checked", "true");
  await userEvent.click(telegram);
  await waitFor(() => expect(telegram).toHaveAttribute("aria-checked", "false"));
});

/* A locked tile showing 23/50 beats a dead grey square: the whole catalog comes back with its
   progress, not just what is already earned. */
test("locked achievements show real progress, earned ones read as done", async () => {
  openProfile();

  expect(await screen.findByText("Fifty strong", {}, { timeout: 4000 })).toBeInTheDocument();
  expect(screen.getByText("23/50")).toBeInTheDocument();

  await userEvent.click(screen.getByText("Fifty strong"));
  const sheet = await screen.findByRole("dialog", { name: "Fifty strong" });
  expect(within(sheet).getByText("Log 50 workouts")).toBeInTheDocument();
  expect(within(sheet).getByText("23 / 50")).toBeInTheDocument();
});
