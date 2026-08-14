import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { resetDb } from "@/mocks/handlers";
import { server } from "@/mocks/node";
import { setToken } from "@/shared/api/client";
import { App, rankOf } from "./App";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  vi.unstubAllEnvs();
  server.resetHandlers();
  resetDb();
  setToken(null);
});
afterAll(() => server.close());

test("boots, silently authenticates and shows the rooms list", async () => {
  window.history.replaceState(null, "", "/");
  render(<App />);
  expect(await screen.findByText("My rooms", {}, { timeout: 4000 })).toBeInTheDocument();
  expect(await screen.findByText("Железные братья", {}, { timeout: 4000 })).toBeInTheDocument();
  expect(screen.getByText("Утренние тренировки")).toBeInTheDocument();
});

test("keeps PWA installation out of the website login screen", async () => {
  vi.stubEnv("VITE_API_MOCK", "1");
  window.history.replaceState(null, "", "/?mockAuth=web");
  render(<App />);

  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  expect(screen.queryByText("Standalone window")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Install BuddyGym/ })).not.toBeInTheDocument();
});

test("offers PWA installation after website login", async () => {
  vi.stubEnv("VITE_API_MOCK", "1");
  window.history.replaceState(null, "", "/?mockAuth=web&mockPwa=1");
  render(<App />);

  await screen.findByRole("heading", { name: "Welcome back" });
  await userEvent.type(screen.getByLabelText("Unique username"), "kosttiik");
  await userEvent.type(screen.getByLabelText("Password"), "password123");
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));

  expect(await screen.findByText("Standalone window", {}, { timeout: 4000 })).toBeInTheDocument();
});

/* An unlisted route falls back to a shallow rank, so the boards used to page backwards on the
   way in. Every nested room screen must sit deeper than the room itself. */
test("the boards page deeper than the room they belong to", () => {
  const room = rankOf("/rooms/2");
  expect(rankOf("/rooms/2/board")).toBeGreaterThan(room);
  expect(rankOf("/rooms/2/members")).toBeGreaterThan(room);
});
