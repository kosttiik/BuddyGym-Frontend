import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useEffect } from "react";
import { useRooms } from "@/entities/room";
import type { RoomWithProgress } from "@/shared/api/types";
import { formatDay, useI18n } from "@/shared/i18n";
import { IconDumbbell, IconKey, IconPlus, IconUsers } from "@/shared/icons";
import { popItem, riseItem, stagger, tapSubtle } from "@/shared/lib/motion";
import { useFirstReveal } from "@/shared/lib/playOnce";
import { isStreakAtRisk } from "@/shared/lib/streak";
import { getStartParam } from "@/shared/lib/telegram";
import {
  AppHeader,
  Badge,
  Button,
  CODE_LENGTH,
  GlassCard,
  Page,
  ProgressCounter,
  PullToRefresh,
  RoomAvatar,
  SegmentedProgress,
  Skeleton,
  StreakFlame,
  sanitizeCode,
} from "@/shared/ui";
import styles from "./RoomsPage.module.css";

const DEEPLINK_KEY = "bg.deeplink.handled";

const listVariants = stagger(0.07);

export function RoomsPage() {
  const { t } = useI18n();
  const rooms = useRooms();
  const navigate = useNavigate();
  const firstReveal = useFirstReveal("rooms-list");

  /* deep links: t.me/...?startapp=CODE opens the join screen, ?startapp=room_<id> the room */
  useEffect(() => {
    const raw = getStartParam();
    if (!raw) {
      return;
    }
    try {
      if (sessionStorage.getItem(DEEPLINK_KEY)) {
        return;
      }
      /* the notification bot links straight at a room: startapp=room_<id> */
      const room = /^room_(\d+)$/.exec(raw);
      if (room) {
        sessionStorage.setItem(DEEPLINK_KEY, "1");
        void navigate({ to: "/rooms/$roomId", params: { roomId: room[1] as string } });
        return;
      }
      const code = sanitizeCode(raw);
      if (code.length === CODE_LENGTH) {
        sessionStorage.setItem(DEEPLINK_KEY, "1");
        void navigate({ to: "/join", search: { code } });
      }
    } catch {
      /* without sessionStorage just skip the deep link */
    }
  }, [navigate]);

  return (
    <PullToRefresh onRefresh={() => rooms.refetch()}>
      <AppHeader />
      <Page bottomSpace className={styles.page}>
        <h1 className={styles.title}>{t.rooms.title}</h1>

        {rooms.isPending && <RoomsSkeleton />}

        {rooms.isSuccess && rooms.data.length === 0 && <EmptyState />}

        {rooms.isSuccess && rooms.data.length > 0 && (
          <motion.div
            className={styles.list}
            variants={listVariants}
            initial={firstReveal ? "hidden" : false}
            animate="visible"
          >
            {rooms.data.map((room) => (
              <motion.div key={room.id} variants={riseItem} whileTap={tapSubtle}>
                <RoomCard room={room} />
              </motion.div>
            ))}
          </motion.div>
        )}

        {rooms.isError && (
          <GlassCard className={styles.errorCard}>
            <p className={styles.errorText}>{t.errors.generic}</p>
            <Button variant="secondary" size="sm" onClick={() => rooms.refetch()}>
              {t.common.retry}
            </Button>
          </GlassCard>
        )}
      </Page>

      <div className={styles.ctaRow}>
        <Button
          className={styles.ctaCreate}
          icon={<IconPlus size={15} />}
          onClick={() => navigate({ to: "/rooms/new" })}
        >
          {t.rooms.create}
        </Button>
        <Button
          variant="secondary"
          className={styles.ctaOpen}
          icon={<IconUsers size={15} />}
          onClick={() => navigate({ to: "/rooms/open" })}
        >
          {t.rooms.browseOpen}
        </Button>
        <Button
          variant="secondary"
          className={styles.ctaJoin}
          icon={<IconKey size={15} />}
          onClick={() => navigate({ to: "/join", search: { code: undefined } })}
        >
          {t.rooms.byCode}
        </Button>
      </div>
    </PullToRefresh>
  );
}

function RoomCard({ room }: { room: RoomWithProgress }) {
  const { t, locale } = useI18n();
  return (
    <GlassCard className={styles.roomCard}>
      <Link
        to="/rooms/$roomId"
        params={{ roomId: String(room.id) }}
        className={styles.cardLink}
        aria-label={room.name}
      />
      <div className={styles.cardTop}>
        <RoomAvatar roomId={room.id} name={room.name} hasAvatar={room.has_avatar} size={42} />
        <span className={styles.roomName}>{room.name}</span>
        <span className={styles.cardTags}>
          <StreakFlame
            streak={room.streak}
            atRisk={isStreakAtRisk({
              streak: room.streak,
              workouts: room.workouts_count,
              goal: room.my_goal || room.goal_per_period,
              periodEndsAt: room.period_ends_at,
            })}
          />
          <Badge tone={room.kind === "open" ? "green" : "purple"}>
            {room.kind === "open" ? t.rooms.openBadge : t.rooms.inviteBadge}
          </Badge>
        </span>
      </div>
      <p className={styles.roomMeta}>
        {t.rooms.members(room.members_count)} ·{" "}
        {t.rooms.goalMeta(
          room.my_goal || room.goal_per_period,
          room.period_days,
          room.calendar_week,
        )}{" "}
        · {t.rooms.resetsOn(formatDay(room.period_ends_at, locale))}
      </p>
      <div className={styles.progressRow}>
        <SegmentedProgress
          value={room.workouts_count}
          goal={room.my_goal || room.goal_per_period}
          trackId={`room:${room.id}`}
        />
        <ProgressCounter
          value={room.workouts_count}
          goal={room.my_goal || room.goal_per_period}
          trackId={`room:${room.id}`}
        />
      </div>
    </GlassCard>
  );
}

function RoomsSkeleton() {
  return (
    <div className={styles.list} aria-hidden="true">
      {[1, 0.75, 0.5].map((opacity) => (
        <GlassCard key={opacity} style={{ opacity }}>
          <div className={styles.cardTop}>
            <Skeleton width="55%" height={17} />
            <Skeleton width={64} height={22} radius={20} />
          </div>
          <Skeleton width="70%" height={13} style={{ marginTop: 10 }} />
          <Skeleton width="100%" height={12} radius={7} style={{ marginTop: 14 }} />
        </GlassCard>
      ))}
    </div>
  );
}

function EmptyState() {
  const { t } = useI18n();
  const firstReveal = useFirstReveal("rooms-empty");
  const steps = [t.empty.step1, t.empty.step2, t.empty.step3];
  return (
    <motion.div
      className={styles.empty}
      variants={listVariants}
      initial={firstReveal ? "hidden" : false}
      animate="visible"
    >
      <motion.span className={styles.emptyIcon} variants={popItem}>
        <motion.span
          style={{ display: "inline-flex" }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <IconDumbbell size={44} />
        </motion.span>
      </motion.span>
      <motion.h2 className={styles.emptyTitle} variants={riseItem}>
        {t.empty.title}
      </motion.h2>
      <motion.p className={styles.emptySubtitle} variants={riseItem}>
        {t.empty.subtitle}
      </motion.p>
      <div className={styles.steps}>
        {steps.map((step, i) => (
          <motion.div key={step} variants={riseItem}>
            <GlassCard className={styles.stepRow}>
              <span className={styles.stepNumber}>{i + 1}</span>
              <span className={styles.stepText}>{step}</span>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
