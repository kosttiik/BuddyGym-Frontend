import { ensureBotWriteAccess, getRawInitData } from "@/shared/lib/telegram";
import { api, registerAuthRefresh, setToken } from "./client";
import type { AuthTelegramResponse } from "./types";

/* Outside Telegram the backend rejects this value; the MSW mock accepts it. */
const DEV_INIT_DATA = "mock-init-data";

export async function authenticate(): Promise<AuthTelegramResponse> {
  const initData = getRawInitData() ?? DEV_INIT_DATA;
  const res = await api.post<AuthTelegramResponse>("/auth/telegram", { init_data: initData });
  setToken(res.token);
  void ensureBotWriteAccess();
  void syncTimezone(res.user.timezone);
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
  await authenticate();
});
