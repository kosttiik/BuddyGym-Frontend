import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { resetDb } from "@/mocks/handlers";
import { server } from "@/mocks/node";
import { setToken } from "@/shared/api/client";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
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

/* Room 1 is goal 3 per period: Лера 3 (met it), Костя 2, Дима 1, Паша 0 and freshly joined. */
function openBoard() {
  window.history.replaceState(null, "", "/rooms/1/board");
  render(<App />);
}

test("the hall of fame shows active members before they hit the goal", async () => {
  openBoard();

  const podium = await screen.findByTestId("podium", {}, { timeout: 4000 });
  const names = within(podium).getAllByTestId("podium-name");
  expect(names).toHaveLength(3);
  expect(names[1]).toHaveTextContent("Лера");
  expect(names[0]).toHaveTextContent("Костя");
  expect(names[2]).toHaveTextContent("Дима");
  expect(screen.queryByTestId("missed-record")).not.toBeInTheDocument();
});

/* The worst now take the podium, so the shame board reads like the honour one, inverted. */
test("the hall of shame puts the worst on the podium and keeps the goal-hitter off it", async () => {
  openBoard();

  await userEvent.click(
    await screen.findByRole("radio", { name: "Hall of shame" }, { timeout: 4000 }),
  );

  const podium = await screen.findByTestId("podium");
  const names = within(podium).getAllByTestId("podium-name");

  // Лера hit the goal of 3, so the board has nothing on her
  expect(podium).not.toHaveTextContent("Лера");
  // Паша has not lived through a closed period yet: no judgment, no shame
  expect(podium).not.toHaveTextContent("Паша");
  // the worst judged member stands in the middle
  expect(names[0]).toHaveTextContent("Костя");
  expect(names[1]).toHaveTextContent("Дима");
  expect(within(podium).getAllByText(/1\/3|2\/3/).length).toBeGreaterThan(0);
  expect(screen.getByTestId("missed-record")).toHaveTextContent(/Костя — 3 (пропуска|misses)/);
});

/* A room where no period has closed yet must not shame anyone. */
test("the hall of shame is empty until the first period closes", async () => {
  window.history.replaceState(null, "", "/rooms/4/board");
  render(<App />);

  await userEvent.click(
    await screen.findByRole("radio", { name: "Hall of shame" }, { timeout: 4000 }),
  );

  expect(await screen.findByText("The first period is still running")).toBeInTheDocument();
  expect(screen.queryByTestId("podium")).not.toBeInTheDocument();
});
