import { AnimatePresence } from "motion/react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { authenticate } from "@/shared/api/auth";
import { isInsideTelegram } from "@/shared/lib/telegram";
import { Splash } from "./Splash";
import { WebAuth } from "./WebAuth";

type AuthState = "pending" | "ready" | "error";

/* Min splash time so the intro reads even when auth resolves instantly. */
const MIN_SPLASH_MS = 1000;

export function AuthGate({ children, onReady }: { children: ReactNode; onReady?: () => void }) {
  const [state, setState] = useState<AuthState>("pending");
  const [minElapsed, setMinElapsed] = useState(false);

  const run = useCallback(() => {
    if (
      import.meta.env.VITE_API_MOCK === "1" &&
      new URLSearchParams(location.search).get("mockAuth") === "web"
    ) {
      setState("error");
      return;
    }
    setState("pending");
    authenticate()
      .then(() => setState("ready"))
      .catch(() => setState("error"));
  }, []);

  useEffect(run, [run]);

  useEffect(() => {
    const id = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, []);

  const webLogin = state === "error" && !isInsideTelegram();
  const showSplash = !webLogin && (state !== "ready" || !minElapsed);
  const splashStatus = state === "error" ? "error" : state === "ready" ? "ready" : "pending";

  return (
    <>
      {state === "ready" && children}
      {webLogin && (
        <WebAuth
          onAuthenticated={() => {
            setState("ready");
            setMinElapsed(true);
            onReady?.();
          }}
        />
      )}
      <AnimatePresence onExitComplete={state === "ready" ? onReady : undefined}>
        {showSplash && <Splash key="splash" status={splashStatus} onRetry={run} />}
      </AnimatePresence>
    </>
  );
}
