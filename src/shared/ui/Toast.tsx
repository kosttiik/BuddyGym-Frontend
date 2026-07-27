import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/shared/i18n";
import { IconAlert, IconCheck, IconCross, IconInfo } from "@/shared/icons";
import { hapticNotify } from "@/shared/lib/haptics";
import styles from "./Toast.module.css";

const TOAST_TTL_MS = 4000;

export type ToastTone = "error" | "warning" | "success";

/* every toast carries a mark: a caller may pass its own, otherwise the tone picks one */
function toneIcon(tone: ToastTone | undefined) {
  if (tone === "success") {
    return <IconCheck size={18} />;
  }
  return tone === "warning" ? <IconInfo size={18} /> : <IconAlert size={18} />;
}

export type ToastInput = {
  title: string;
  description?: string;
  icon?: ReactNode;
  tone?: ToastTone;
};

type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

export function useToast(): (toast: ToastInput) => void {
  const show = useContext(ToastContext);
  if (!show) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (toast: ToastInput) => {
      const id = nextId.current++;
      hapticNotify(
        toast.tone === "success" ? "success" : toast.tone === "warning" ? "warning" : "error",
      );
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => dismiss(id), TOAST_TTL_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className={styles.stack} aria-live="polite" aria-atomic="false">
          <AnimatePresence mode="popLayout">
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                layout
                className={styles.toast}
                data-tone={toast.tone ?? "error"}
                data-description={Boolean(toast.description)}
                role={toast.tone === "success" ? "status" : "alert"}
                initial={reduce ? false : { opacity: 0, y: -18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 520, damping: 38, mass: 0.8 }
                }
                onClick={() => dismiss(toast.id)}
              >
                <span className={styles.icon} data-tone={toast.tone ?? "error"} aria-hidden="true">
                  {toast.icon ?? toneIcon(toast.tone)}
                </span>
                <span className={styles.text}>
                  <span className={styles.title}>{toast.title}</span>
                  {toast.description && (
                    <span className={styles.description}>{toast.description}</span>
                  )}
                </span>
                <button
                  type="button"
                  className={styles.dismiss}
                  aria-label={t.common.close}
                  onClick={(event) => {
                    event.stopPropagation();
                    dismiss(toast.id);
                  }}
                >
                  <IconCross size={13} />
                </button>
                <motion.span
                  className={styles.progress}
                  data-tone={toast.tone ?? "error"}
                  initial={{ scaleX: 1 }}
                  animate={reduce ? undefined : { scaleX: 0 }}
                  transition={{ duration: TOAST_TTL_MS / 1000, ease: "linear" }}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
