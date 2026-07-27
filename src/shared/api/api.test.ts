import { HttpResponse, http } from "msw";
import { createDb } from "@/mocks/db";
import { resetDb } from "@/mocks/handlers";
import { server } from "@/mocks/node";
import { authenticate, login, register } from "./auth";
import { ApiError, api, getToken, setToken } from "./client";
import type { MeResponse, RoomWithProgress } from "./types";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  resetDb();
  setToken(null);
});
afterAll(() => server.close());

describe("authenticate", () => {
  it("exchanges init data for a token and stores it", async () => {
    const res = await authenticate();
    expect(res.token).toBe("mock-token");
    expect(getToken()).toBe("mock-token");
  });

  /* The server closes periods at the user's local midnight, so it must know the zone. */
  it("reports the device timezone when it differs from the stored one", async () => {
    const patched: unknown[] = [];
    server.use(
      http.post("/api/v1/auth/telegram", () =>
        HttpResponse.json({
          token: "mock-token",
          user: { ...createDb().me, timezone: "Pacific/Auckland" },
        }),
      ),
      http.patch("/api/v1/me", async ({ request }) => {
        patched.push(await request.json());
        return HttpResponse.json({});
      }),
    );

    await authenticate();
    await vi.waitFor(() => expect(patched).toHaveLength(1));
    expect(patched[0]).toEqual({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  });
});

describe("web authentication", () => {
  it("registers and logs in with the same username", async () => {
    const registered = await register("Атлет", "new_athlete", "a secure password");
    expect(registered.user).toMatchObject({
      first_name: "Атлет",
      username: "new_athlete",
    });

    const loggedIn = await login("new_athlete", "a secure password");
    expect(loggedIn.token).toBe("mock-token");
    expect(getToken()).toBe("mock-token");
  });
});

describe("api client", () => {
  it("fetches typed data", async () => {
    const rooms = await api.get<RoomWithProgress[]>("/rooms");
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms[0]).toMatchObject({ id: 1, members_count: 4 });
  });

  it("throws ApiError with backend message and status", async () => {
    server.use(
      http.get("/api/v1/rooms/:id", () =>
        HttpResponse.json({ error: "room members only" }, { status: 403 }),
      ),
    );
    const err = await api.get("/rooms/99").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(403);
    expect((err as ApiError).message).toBe("room members only");
  });

  it("silently re-authenticates once on 401 and retries", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/me", () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json({ error: "unauthorized" }, { status: 401 });
        }
        return HttpResponse.json({
          user: { id: 1 },
          achievements: [],
        });
      }),
    );
    const me = await api.get<MeResponse>("/me");
    expect(me.user.id).toBe(1);
    expect(calls).toBe(2);
    expect(getToken()).toBe("mock-token");
  });

  it("returns undefined for 204 responses", async () => {
    await expect(api.post<void>("/rooms/1/leave")).resolves.toBeUndefined();
  });
});

describe("vote handler", () => {
  it("rejects a duplicate vote with 409", async () => {
    await api.post("/checkins/c-1/vote", { approve: true });
    const err = await api.post("/checkins/c-1/vote", { approve: true }).catch((e: unknown) => e);
    expect((err as ApiError).status).toBe(409);
  });

  it("approves the checkin once the quorum is reached", async () => {
    const checkin = await api.post<{ status: string; votes_approve: number }>(
      "/checkins/c-1/vote",
      { approve: true },
    );
    expect(checkin.votes_approve).toBe(2);
    expect(checkin.status).toBe("approved");
  });
});
