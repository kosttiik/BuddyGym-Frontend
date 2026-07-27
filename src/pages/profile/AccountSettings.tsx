import { motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  useDeleteMyAvatar,
  useSetAccountState,
  useSetCredentials,
  useUpdateProfile,
  useUploadMyAvatar,
} from "@/entities/user";
import { logout, PASSWORD_MIN_LENGTH } from "@/shared/api/auth";
import { api } from "@/shared/api/client";
import type { AccountState, User } from "@/shared/api/types";
import { useI18n } from "@/shared/i18n";
import {
  IconAt,
  IconBell,
  IconDownload,
  IconImage,
  IconLockKeyhole,
  IconLogout,
  IconTelegram,
  IconTrash,
} from "@/shared/icons";
import { compressAvatar } from "@/shared/lib/photo";
import { disablePush, enablePush, PushSetupError } from "@/shared/lib/push";
import { requestPwaInstall } from "@/shared/lib/pwa";
import { isInsideTelegram, isRecoveryLaunch, telegramMiniAppUrl } from "@/shared/lib/telegram";
import { useApiErrorToast } from "@/shared/lib/useApiErrorToast";
import { BottomSheet, Button, TextField, useToast } from "@/shared/ui";
import styles from "./AccountSettings.module.css";

export function AccountSettings({
  open,
  onClose,
  user,
  account,
}: {
  open: boolean;
  onClose: () => void;
  user: User;
  account: AccountState;
}) {
  const { t } = useI18n();
  const showToast = useToast();
  const showApiError = useApiErrorToast();
  const updateProfile = useUpdateProfile();
  const setCredentials = useSetCredentials();
  const uploadAvatar = useUploadMyAvatar();
  const deleteAvatar = useDeleteMyAvatar();
  const setAccountState = useSetAccountState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [firstName, setFirstName] = useState(user.first_name);
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [recovering, setRecovering] = useState(isRecoveryLaunch);
  const [busyPush, setBusyPush] = useState(false);
  const [busyTelegram, setBusyTelegram] = useState(false);
  const profileValid = firstName.trim().length > 0 && /^[a-z0-9_]{3,32}$/.test(username);

  useEffect(() => {
    if (open) {
      setFirstName(user.first_name);
      setUsername(user.username);
      setPassword("");
      setCurrentPassword("");
    }
  }, [open, user]);

  const saveProfile = async () => {
    try {
      await updateProfile.mutateAsync({ first_name: firstName, username });
      showToast({ title: t.account.profileSaved, tone: "success" });
    } catch (error) {
      showApiError(error);
    }
  };

  const saveCredentials = async () => {
    try {
      await setCredentials.mutateAsync({
        username,
        password,
        current_password: currentPassword,
      });
      setPassword("");
      setCurrentPassword("");
      setRecovering(false);
      showToast({ title: t.account.passwordSaved, tone: "success" });
    } catch (error) {
      showApiError(error);
    }
  };

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    try {
      const avatar = await compressAvatar(file);
      await uploadAvatar.mutateAsync(avatar.file);
      showToast({ title: t.account.avatarSaved, tone: "success" });
    } catch (error) {
      showApiError(error);
    }
  };

  const togglePush = async () => {
    setBusyPush(true);
    try {
      const next = account.push_enabled ? await disablePush() : await enablePush();
      setAccountState(next);
    } catch (error) {
      const title =
        error instanceof PushSetupError && error.code === "denied"
          ? t.account.pushDenied
          : error instanceof PushSetupError && error.code === "unsupported"
            ? t.account.pushUnsupported
            : t.account.pushSetupFailed;
      showToast({ title, tone: "error" });
    } finally {
      setBusyPush(false);
    }
  };

  const toggleTelegram = async () => {
    setBusyTelegram(true);
    try {
      const next = await api.patch<AccountState>("/me/notification-preferences", {
        telegram_enabled: !account.telegram_notifications_enabled,
      });
      setAccountState(next);
    } catch (error) {
      showApiError(error);
    } finally {
      setBusyTelegram(false);
    }
  };

  const linkTelegram = async () => {
    try {
      const result = await api.post<{ token: string }>("/me/telegram-link");
      const url = telegramMiniAppUrl(`link_${result.token}`);
      if (url) window.open(url, "_blank", "noopener");
    } catch (error) {
      showApiError(error);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.account.title}
      className={styles.sheet}
      scrollable
    >
      <section className={styles.section}>
        <h3>{t.account.profile}</h3>
        <div className={styles.avatarActions}>
          <Button
            variant="secondary"
            size="sm"
            icon={<IconImage size={15} />}
            onClick={() => fileRef.current?.click()}
            disabled={uploadAvatar.isPending}
          >
            {t.account.chooseAvatar}
          </Button>
          {user.has_avatar && (
            <Button
              variant="ghost"
              size="sm"
              icon={<IconTrash size={14} />}
              onClick={() => deleteAvatar.mutate(undefined, { onError: showApiError })}
            >
              {t.account.removeAvatar}
            </Button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className={styles.hidden}
          onChange={(event) => {
            void pickAvatar(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <TextField
          label={t.webAuth.name}
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          maxLength={64}
        />
        <div className={styles.withIcon}>
          <IconAt size={17} />
          <TextField
            label={t.webAuth.username}
            value={username}
            onChange={(event) => setUsername(event.target.value.toLowerCase())}
            minLength={3}
            maxLength={32}
            pattern="[a-z0-9_]+"
          />
        </div>
        <Button
          block
          variant="secondary"
          onClick={() => void saveProfile()}
          disabled={!profileValid || updateProfile.isPending}
        >
          {t.account.saveProfile}
        </Button>
      </section>

      <section className={styles.section}>
        <h3>{t.account.webAccess}</h3>
        <p>
          {recovering
            ? t.account.recoveryBody
            : account.web_login_enabled
              ? t.account.webAccessReady
              : t.account.webAccessBody}
        </p>
        {account.web_login_enabled && !recovering && (
          <div className={styles.withIcon}>
            <IconLockKeyhole size={17} />
            <TextField
              label={t.account.currentPassword}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              type="password"
              autoComplete="current-password"
              maxLength={128}
            />
          </div>
        )}
        <div className={styles.withIcon}>
          <IconLockKeyhole size={17} />
          <TextField
            label={account.web_login_enabled ? t.account.newPassword : t.webAuth.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            minLength={PASSWORD_MIN_LENGTH}
            maxLength={128}
            placeholder={t.webAuth.passwordPlaceholder}
          />
        </div>
        <Button
          block
          onClick={() => void saveCredentials()}
          disabled={
            password.length < PASSWORD_MIN_LENGTH ||
            !profileValid ||
            (account.web_login_enabled && !recovering && currentPassword.length === 0) ||
            setCredentials.isPending
          }
        >
          {account.web_login_enabled ? t.account.changePassword : t.account.enableWebAccess}
        </Button>
      </section>

      <section className={styles.section}>
        <h3>{t.account.connections}</h3>
        {!account.telegram_linked && (
          <SettingRow
            icon={<IconTelegram size={18} />}
            title={t.account.linkTelegram}
            body={t.account.linkTelegramBody}
            action={t.account.link}
            onClick={() => void linkTelegram()}
          />
        )}
        <SettingRow
          icon={<IconBell size={18} />}
          title={t.account.push}
          body={account.push_enabled ? t.account.enabled : t.account.disabled}
          checked={account.push_enabled}
          onClick={() => void togglePush()}
          disabled={busyPush}
        />
        {account.telegram_linked && (
          <SettingRow
            icon={<IconTelegram size={18} />}
            title={t.account.telegramNotifications}
            body={account.telegram_notifications_enabled ? t.account.enabled : t.account.disabled}
            checked={account.telegram_notifications_enabled}
            onClick={() => void toggleTelegram()}
            disabled={busyTelegram}
          />
        )}
        <SettingRow
          icon={<IconDownload size={18} />}
          title={t.pwa.profileAction}
          body={t.account.installBody}
          action={t.pwa.install}
          onClick={requestPwaInstall}
        />
      </section>

      {!isInsideTelegram() && (
        <div>
          <Button
            block
            variant="ghost"
            icon={<IconLogout size={16} />}
            onClick={() => void logout().then(() => location.reload())}
          >
            {t.account.logout}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}

function SettingRow({
  icon,
  title,
  body,
  action,
  checked,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: string;
  checked?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className={styles.settingRow}>
      <span className={styles.settingIcon}>{icon}</span>
      <span className={styles.settingCopy}>
        <strong>{title}</strong>
        <span>{body}</span>
      </span>
      {typeof checked === "boolean" ? (
        <motion.button
          type="button"
          className={styles.toggle}
          role="switch"
          aria-checked={checked}
          aria-label={title}
          onClick={onClick}
          disabled={disabled}
          whileTap={{ scale: 0.92 }}
        >
          <motion.span
            className={styles.toggleThumb}
            animate={{ x: checked ? 18 : 0 }}
            transition={{ type: "spring", stiffness: 560, damping: 32 }}
          />
        </motion.button>
      ) : (
        <button type="button" onClick={onClick} disabled={disabled}>
          {action}
        </button>
      )}
    </div>
  );
}
