import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type FormEvent, useState } from "react";
import { login, PASSWORD_MIN_LENGTH, register } from "@/shared/api/auth";
import { ApiError } from "@/shared/api/client";
import { useI18n } from "@/shared/i18n";
import { IconAt, IconDownload, IconDumbbell, IconLockKeyhole, IconUsers } from "@/shared/icons";
import { riseItem, spring, stagger } from "@/shared/lib/motion";
import { isStandalone, requestPwaInstall } from "@/shared/lib/pwa";
import { recoveryEntry } from "@/shared/lib/telegram";
import { Button, TextField } from "@/shared/ui";
import styles from "./WebAuth.module.css";

type Mode = "login" | "register";

export function WebAuth({ onAuthenticated }: { onAuthenticated: () => void }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("login");
  const [firstName, setFirstName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const recovery = recoveryEntry();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if (mode === "register") {
        await register(firstName, username, password);
      } else {
        await login(username, password);
      }
      onAuthenticated();
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) {
        setError(t.webAuth.usernameTaken);
      } else if (reason instanceof ApiError && reason.status === 401) {
        setError(t.webAuth.invalidCredentials);
      } else {
        setError(t.errors.generic);
      }
    } finally {
      setPending(false);
    }
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    setError("");
    setPassword("");
  };

  return (
    <main className={styles.screen}>
      <motion.div
        className={styles.content}
        variants={stagger(0.08)}
        initial="hidden"
        animate="visible"
      >
        <motion.div className={styles.brand} variants={riseItem}>
          <span className={styles.logo}>
            <IconDumbbell size={38} />
          </span>
          <span className={styles.wordmark}>BuddyGym</span>
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            className={styles.modePanel}
            initial={{ opacity: 0, x: mode === "register" ? 24 : -24, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: mode === "register" ? -18 : 18, scale: 0.99 }}
            transition={spring.soft}
          >
            <div className={styles.intro}>
              <h1>{mode === "login" ? t.webAuth.loginTitle : t.webAuth.registerTitle}</h1>
              <p>{mode === "login" ? t.webAuth.loginBody : t.webAuth.registerBody}</p>
            </div>

            <form className={styles.card} onSubmit={submit}>
              {mode === "register" && (
                <TextField
                  label={t.webAuth.name}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  autoComplete="name"
                  maxLength={64}
                  placeholder={t.webAuth.namePlaceholder}
                  required
                />
              )}
              <div className={styles.withIcon}>
                <IconAt size={18} />
                <TextField
                  label={t.webAuth.username}
                  value={username}
                  onChange={(event) => setUsername(event.target.value.toLowerCase())}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  minLength={3}
                  maxLength={32}
                  pattern="[a-z0-9_]+"
                  placeholder={t.webAuth.usernamePlaceholder}
                  required
                />
              </div>
              <div className={styles.withIcon}>
                <IconLockKeyhole size={18} />
                <TextField
                  label={t.webAuth.password}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={128}
                  placeholder={t.webAuth.passwordPlaceholder}
                  required
                />
              </div>

              {mode === "register" && (
                <p className={styles.recovery}>{t.webAuth.recoveryWarning}</p>
              )}
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <Button block type="submit" disabled={pending}>
                {mode === "login" ? t.webAuth.login : t.webAuth.register}
              </Button>
              {mode === "login" && (
                <>
                  <p className={styles.telegramHint}>{t.webAuth.existingTelegram}</p>
                  {recovery && (
                    <a
                      className={styles.forgot}
                      href={recovery.url}
                      target={recovery.target}
                      rel="noopener noreferrer"
                    >
                      {t.webAuth.forgotPassword}
                    </a>
                  )}
                </>
              )}
            </form>
          </motion.div>
        </AnimatePresence>

        {!isStandalone() && (
          <motion.button
            type="button"
            className={styles.installCta}
            variants={riseItem}
            animate={reduce ? undefined : { scale: [1, 1.025, 1] }}
            transition={{ delay: 1.1, duration: 0.55 }}
            whileTap={{ scale: 0.95 }}
            onClick={requestPwaInstall}
          >
            <span>
              <IconDownload size={19} />
            </span>
            <strong>{t.pwa.title}</strong>
            <small>{t.pwa.body}</small>
          </motion.button>
        )}

        <motion.button
          type="button"
          className={styles.switch}
          variants={riseItem}
          whileTap={{ scale: 0.94 }}
          transition={spring.snappy}
          onClick={() => changeMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? t.webAuth.toRegister : t.webAuth.toLogin}
        </motion.button>

        <motion.div className={styles.trust} variants={riseItem}>
          <span>
            <IconUsers size={16} />
            {t.webAuth.sameAccount}
          </span>
          <span>
            <IconLockKeyhole size={16} />
            {t.webAuth.privateData}
          </span>
        </motion.div>
      </motion.div>
    </main>
  );
}
