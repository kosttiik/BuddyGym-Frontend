import {
  ensureBotWriteAccess,
  getRawInitData,
  getStartParam,
  isInsideTelegram,
} from "@/shared/lib/telegram";
import { api, registerAuthRefresh, setToken } from "./client";
import type { AuthTelegramResponse } from "./types";

/* Outside Telegram the backend rejects this value; the MSW mock accepts it. */
const DEV_INIT_DATA = "mock-init-data";
export const PASSWORD_MIN_LENGTH = 8;

export async function authenticate(): Promise<AuthTelegramResponse> {
  const mock = import.meta.env.VITE_API_MOCK === "1" || import.meta.env.MODE === "test";
  if (!isInsideTelegram() && !mock) {
    return refreshSession();
  }
  const initData = getRawInitData() ?? DEV_INIT_DATA;
  const start = getStartParam();
  const linkToken = start?.startsWith("link_") ? start.slice(5) : undefined;
  const res = await api.postPublic<AuthTelegramResponse>("/auth/telegram", {
    init_data: initData,
    link_token: linkToken,
  });
  setToken(res.token);
  void ensureBotWriteAccess();
  void syncTimezone(res.user.timezone);
  return res;
}

export async function login(username: string, password: string): Promise<AuthTelegramResponse> {
  const res = await api.postPublic<AuthTelegramResponse>("/auth/login", { username, password });
  setToken(res.token);
  void syncTimezone(res.user.timezone);
  return res;
}

export async function register(
  firstName: string,
  username: string,
  password: string,
): Promise<AuthTelegramResponse> {
  const res = await api.postPublic<AuthTelegramResponse>("/auth/register", {
    first_name: firstName,
    username,
    password,
  });
  setToken(res.token);
  void syncTimezone(res.user.timezone);
  return res;
}

export async function refreshSession(): Promise<AuthTelegramResponse> {
  const res = await api.postPublic<AuthTelegramResponse>("/auth/refresh");
  setToken(res.token);
  return res;
}

export async function logout(): Promise<void> {
  await api.postPublic<void>("/auth/logout");
  setToken(null);
}

export async function setCredentials(
  username: string,
  password: string,
  currentPassword: string,
): Promise<AuthTelegramResponse> {
  const res = await api.patch<AuthTelegramResponse>("/me/credentials", {
    username,
    password,
    current_password: currentPassword || undefined,
  });
  setToken(res.token);
  return res;
}

/* The server closes periods and dedupes "today" at the user's local midnight, so it needs
   the zone the device is actually in. Travelling moves it on the next launch. */
async function syncTimezone(current: string): Promise<void> {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!zone || zone === current) {
    return;
  }
  await api.patch("/me", { timezone: zone }).catch(() => {});
}

registerAuthRefresh(async () => {
  if (
    isInsideTelegram() ||
    import.meta.env.VITE_API_MOCK === "1" ||
    import.meta.env.MODE === "test"
  ) {
    await authenticate();
  } else {
    await refreshSession();
  }
});
