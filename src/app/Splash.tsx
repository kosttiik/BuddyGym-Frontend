import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/shared/i18n";
import { IconAlert, IconCheck, IconDumbbell, IconLightning } from "@/shared/icons";
import { ease, spring } from "@/shared/lib/motion";
import { Button } from "@/shared/ui";
import styles from "./Splash.module.css";

type SplashStatus = "pending" | "ready" | "error";
type StepState = "pending" | "active" | "done" | "error";

const WORDMARK = "BuddyGym";

export function Splash({ status, onRetry }: { status: SplashStatus; onRetry: () => void }) {
  const reduce = useReducedMotion();
  const { t } = useI18n();
  const copy =
    status === "error"
      ? { title: t.loading.splashErrorTitle, body: t.loading.splashErrorBody }
      : status === "ready"
        ? { title: t.loading.splashReadyTitle, body: t.loading.splashReadyBody }
        : { title: t.loading.splashCheckingTitle, body: t.loading.splashCheckingBody };
  const accessState: StepState =
    status === "error" ? "error" : status === "ready" ? "done" : "active";
  const appState: StepState = status === "ready" ? "active" : "pending";

  return (
    <motion.div
      className={styles.splash}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.45, ease: ease.exit }}
    >
      <div className={styles.backdrop} aria-hidden="true">
        <motion.span
          className={styles.bloom}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 0.85, 0.6], scale: [0.4, 1.15, 1] }}
          transition={{ duration: 1.6, ease: ease.entry, times: [0, 0.5, 1] }}
        />
        <span className={`${styles.ring} ${styles.ringOne}`} />
        <span className={`${styles.ring} ${styles.ringTwo}`} />
      </div>

      <div className={styles.content}>
        <span className={styles.kicker}>{t.loading.splashKicker}</span>
        <BrandMark reduce={reduce ?? false} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={status}
            className={styles.statusCard}
            role="status"
            aria-live="polite"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={spring.soft}
          >
            <span
              className={`${styles.statusIcon} ${
                status === "error"
                  ? styles.statusIconError
                  : status === "ready"
                    ? styles.statusIconReady
                    : styles.statusIconPending
              }`}
            >
              {status === "error" ? (
                <IconAlert size={19} />
              ) : status === "ready" ? (
                <IconCheck size={21} />
              ) : (
                <IconLightning size={19} />
              )}
            </span>
            <span className={styles.statusCopy}>
              <strong>{copy.title}</strong>
              <span>{copy.body}</span>
            </span>
          </motion.div>
        </AnimatePresence>

        <ol className={styles.steps} aria-label={t.loading.splashProgress}>
          <Step state={accessState} label={t.loading.splashAccess} />
          <Step state={appState} label={t.loading.splashApp} />
        </ol>

        {status === "error" ? (
          <div className={styles.error}>
            <p className={styles.errorText}>{t.loading.splashErrorHint}</p>
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {t.common.retry}
            </Button>
          </div>
        ) : (
          <p className={styles.hint}>{t.loading.splashHint}</p>
        )}
      </div>
    </motion.div>
  );
}

function BrandMark({ reduce }: { reduce: boolean }) {
  if (reduce) {
    return (
      <div className={styles.brand}>
        <span className={styles.tile}>
          <span className={styles.tileIcon}>
            <IconDumbbell size={54} />
          </span>
        </span>
        <span className={styles.wordmark}>{WORDMARK}</span>
      </div>
    );
  }

  return (
    <div className={styles.brand}>
      <motion.span
        className={styles.tile}
        initial={{ opacity: 0, scale: 0.5, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ ...spring.bouncy, delay: 0.1 }}
      >
        <motion.span
          className={styles.tileSheen}
          initial={{ x: "-160%" }}
          animate={{ x: "160%" }}
          transition={{
            duration: 2.2,
            ease: [0.45, 0.05, 0.55, 0.95],
            repeat: Infinity,
            repeatDelay: 1.6,
          }}
        />
        <motion.span
          className={styles.tileIcon}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...spring.bouncy, delay: 0.32 }}
        >
          <IconDumbbell size={54} />
        </motion.span>
      </motion.span>

      <div className={styles.wordmark} role="img" aria-label={WORDMARK}>
        {WORDMARK.split("").map((ch, i) => (
          <motion.span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed wordmark, index is stable
            key={i}
            aria-hidden="true"
            className={styles.letter}
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ ...spring.soft, delay: 0.55 + i * 0.045 }}
          >
            {ch}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function Step({ state, label }: { state: StepState; label: string }) {
  return (
    <li className={styles.step} data-state={state}>
      <span className={styles.stepMark}>
        {state === "done" ? (
          <IconCheck size={12} />
        ) : state === "error" ? (
          <IconAlert size={12} />
        ) : null}
      </span>
      <span className={styles.stepLabel}>{label}</span>
    </li>
  );
}
