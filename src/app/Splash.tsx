import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/shared/i18n";
import { IconAlert, IconDumbbell } from "@/shared/icons";
import { ease, spring } from "@/shared/lib/motion";
import { Button } from "@/shared/ui";
import styles from "./Splash.module.css";

type SplashStatus = "pending" | "ready" | "error";

const WORDMARK = "BuddyGym";

export function Splash({ status, onRetry }: { status: SplashStatus; onRetry: () => void }) {
  const reduce = useReducedMotion();
  const { t } = useI18n();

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
        <BrandMark reduce={reduce ?? false} />
        {status === "error" ? (
          <motion.div
            className={styles.errorCard}
            role="status"
            aria-live="polite"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring.soft}
          >
            <span className={styles.errorIcon}>
              <IconAlert size={19} />
            </span>
            <span className={styles.errorCopy}>
              <strong>{t.loading.splashErrorTitle}</strong>
              <span>{t.loading.splashErrorBody}</span>
            </span>
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {t.common.retry}
            </Button>
          </motion.div>
        ) : null}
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
        <span className={styles.wordmark} role="img" aria-label={WORDMARK}>
          {WORDMARK}
        </span>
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
