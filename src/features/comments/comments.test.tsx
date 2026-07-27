import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, queryClient } from "@/app/App";
import { db, resetDb } from "@/mocks/handlers";
import { server } from "@/mocks/node";
import { setToken } from "@/shared/api/client";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  resetDb();
  queryClient.clear();
  setToken(null);
  try {
    window.localStorage.clear();
  } catch {
    /* localStorage may be missing in the test environment */
  }
});
afterAll(() => server.close());

async function openPhoto() {
  window.history.replaceState(null, "", "/rooms/2");
  render(<App />);
  const thumbs = await screen.findAllByRole("button", { name: "Марина" }, { timeout: 4000 });
  await userEvent.click(thumbs[thumbs.length - 1] as HTMLElement);
}

test("a comment can be written from the photo and lands in the thread", async () => {
  await openPhoto();

  await userEvent.click(await screen.findByText("Leave a comment"));
  await userEvent.type(screen.getByPlaceholderText("Write something..."), "Красавчик");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));

  expect(await screen.findByText("Красавчик")).toBeInTheDocument();
});

/* The heart is a toggle, not a counter: tapping twice must land back on zero. */
test("the heart toggles the like and the count follows", async () => {
  const checkin = db.checkins.find((c) => c.room_id === 2);
  db.comments.set(checkin?.id ?? "", [
    {
      id: 1,
      checkin_id: checkin?.id ?? "",
      user_id: 3,
      author: db.users.get(3) ?? db.me,
      body: "мем",
      has_photo: false,
      likes: 0,
      liked_by_me: false,
      created_at: new Date().toISOString(),
    },
  ]);

  await openPhoto();
  // the top comment rides on the photo; tapping it opens the whole thread
  await userEvent.click(await screen.findByText("мем"));

  const like = await screen.findByRole("button", { name: "Like" });
  expect(like).toHaveAttribute("aria-pressed", "false");

  await userEvent.click(like);
  expect(await within(like).findByText("1")).toBeInTheDocument();
  expect(like).toHaveAttribute("aria-pressed", "true");

  await userEvent.click(like);
  expect(like).toHaveAttribute("aria-pressed", "false");
});

/* The sheet is a portal and the viewer is another one: the sheet stacked below the photo once
   and swallowed every tap. */
test("the comments sheet opens above the full screen photo", async () => {
  await openPhoto();
  await userEvent.click(await screen.findByText("Leave a comment"));

  const sheet = await screen.findByRole("dialog", { name: "Comments" });
  expect(sheet).toBeVisible();
  expect(screen.getByPlaceholderText("Write something...")).toBeVisible();
});

/* The comments pill used to open the viewer only: writing a reply took a second tap. */
test("the comments pill opens the thread with the input focused", async () => {
  window.history.replaceState(null, "", "/rooms/2");
  render(<App />);

  const pills = await screen.findAllByRole("button", { name: "Comments" }, { timeout: 4000 });
  await userEvent.click(pills[0] as HTMLElement);

  const input = await screen.findByPlaceholderText("Write something...");
  expect(input).toHaveFocus();
});

/* A reply keeps the thread readable: the answer quotes what it answers. */
test("a comment can answer another one and shows the quote", async () => {
  const checkin = db.checkins.find((c) => c.room_id === 2);
  db.comments.set(checkin?.id ?? "", [
    {
      id: 1,
      checkin_id: checkin?.id ?? "",
      user_id: 3,
      author: db.users.get(3) ?? db.me,
      body: "Завтра в 8 утра, кто со мной?",
      has_photo: false,
      likes: 0,
      liked_by_me: false,
      created_at: new Date().toISOString(),
    },
  ]);

  await openPhoto();
  await userEvent.click(await screen.findByText("Завтра в 8 утра, кто со мной?"));

  await userEvent.click(await screen.findByRole("button", { name: "Reply" }));
  expect(await screen.findByText(/Replying to/)).toBeInTheDocument();

  await userEvent.type(screen.getByPlaceholderText("Write something..."), "Я в деле");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));

  expect(await screen.findByText("Я в деле")).toBeInTheDocument();
  const stored = db.comments.get(checkin?.id ?? "") ?? [];
  expect(stored[1]?.reply_to).toBe(1);
  expect(stored[1]?.reply_to_author).toBe("Дима");
});
