import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { useI18n } from "@/shared/i18n";
import { IconBell, IconCross, IconDownload, IconDumbbell, IconShare } from "@/shared/icons";
import {
  dismissPwaPrompt,
  hasInstallPrompt,
  isIosBrowser,
  isStandalone,
  pwaDismissedRecently,
  pwaEvents,
  recordPwaVisit,
  showInstallPrompt,
} from "@/shared/lib/pwa";
import { isInsideTelegram } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui";
import styles from "./PwaPrompt.module.css";

export function PwaPrompt({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [manual, setManual] = useState(false);
  const [iosGuide, setIosGuide] = useState(false);
  const [update, setUpdate] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!ready) return;
    const visits = recordPwaVisit();
    const evaluate = (afterValue = false) => {
      const supported =
        hasInstallPrompt() ||
        isIosBrowser() ||
        isInsideTelegram() ||
        import.meta.env.VITE_API_MOCK === "1";
      if (supported && !isStandalone() && !pwaDismissedRecently() && (afterValue || visits >= 1)) {
        setOpen(true);
      }
    };
    const afterValue = () => evaluate(true);
    const request = () => {
      if (!isInsideTelegram() && !isIosBrowser() && hasInstallPrompt()) {
        setOpen(false);
        void showInstallPrompt().then((result) => {
          if (result === "dismissed") dismissPwaPrompt();
        });
        return;
      }
      setManual(true);
      setOpen(true);
    };
    const foundUpdate = (event: Event) => {
      setUpdate((event as CustomEvent<ServiceWorkerRegistration>).detail);
    };
    evaluate(new URLSearchParams(location.search).get("mockPwa") === "1");
    window.addEventListener(pwaEvents.value, afterValue);
    window.addEventListener(pwaEvents.request, request);
    window.addEventListener(pwaEvents.update, foundUpdate);
    return () => {
      window.removeEventListener(pwaEvents.value, afterValue);
      window.removeEventListener(pwaEvents.request, request);
      window.removeEventListener(pwaEvents.update, foundUpdate);
    };
  }, [ready]);

  const close = () => {
    if (!manual) dismissPwaPrompt();
    setOpen(false);
    setIosGuide(false);
    setManual(false);
  };

  const install = async () => {
    if (isInsideTelegram()) {
      window.open("https://buddygym.ru", "_blank", "noopener,noreferrer");
      return;
    }
    if (isIosBrowser()) {
      setIosGuide(true);
      return;
    }
    const result = await showInstallPrompt();
    if (result === "dismissed") dismissPwaPrompt();
    if (result !== "unavailable" || import.meta.env.VITE_API_MOCK === "1") {
      setOpen(false);
    }
  };

  const applyUpdate = () => {
    update?.waiting?.postMessage({ type: "SKIP_WAITING" });
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), {
      once: true,
    });
  };

  return (
    <>
      <AnimatePresence>
        {open && !isStandalone() && (
          <motion.aside
            className={styles.prompt}
            role="region"
            aria-label={iosGuide ? t.pwa.iosTitle : t.pwa.title}
            aria-live="polite"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 27 }}
          >
            <button
              type="button"
              className={styles.close}
              onClick={close}
              aria-label={t.common.close}
            >
              <IconCross size={15} />
            </button>
            <div className={styles.main}>
              <motion.span
                className={styles.icon}
                animate={
                  reduce
                    ? undefined
                    : {
                        y: [0, -4, 0],
                        rotate: iosGuide ? [0, -5, 4, 0] : [0, 4, -3, 0],
                      }
                }
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              >
                <motion.span
                  className={styles.pulse}
                  animate={reduce ? undefined : { scale: [0.75, 1.45], opacity: [0.45, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                />
                {iosGuide ? <IconShare size={25} /> : <IconDownload size={25} />}
              </motion.span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={iosGuide ? "ios" : "install"}
                  className={styles.copy}
                  initial={reduce ? false : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -8 }}
                  transition={{ duration: reduce ? 0 : 0.2 }}
                >
                  <strong>{iosGuide ? t.pwa.iosTitle : t.pwa.title}</strong>
                  <span>{iosGuide ? t.pwa.iosBody : t.pwa.body}</span>
                </motion.div>
              </AnimatePresence>
              {!iosGuide && (
                <Button size="sm" onClick={() => void install()}>
                  {isInsideTelegram() ? t.pwa.openBrowser : t.pwa.install}
                </Button>
              )}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {iosGuide ? (
                <motion.ol
                  key="steps"
                  className={styles.steps}
                  initial={reduce ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduce ? undefined : { opacity: 0, height: 0 }}
                >
                  <li>
                    <span>1</span>
                    {t.pwa.iosStepShare}
                  </li>
                  <li>
                    <span>2</span>
                    {t.pwa.iosStepHome}
                  </li>
                </motion.ol>
              ) : (
                <motion.div
                  key="benefits"
                  className={styles.benefits}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <span>
                    <IconDumbbell size={13} />
                    {t.pwa.benefitStandalone}
                  </span>
                  <span>
                    <IconBell size={13} />
                    {t.pwa.benefitPush}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {update && (
          <motion.aside
            className={styles.update}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <span>{t.pwa.update}</span>
            <Button size="sm" onClick={applyUpdate}>
              {t.pwa.updateNow}
            </Button>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
