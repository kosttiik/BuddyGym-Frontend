import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/shared/i18n";
import {
  IconBell,
  IconDownload,
  IconDumbbell,
  IconFire,
  IconSparkles,
  IconTelegram,
} from "@/shared/icons";
import { cx } from "@/shared/lib/cx";
import { hapticNotify, hapticSelection } from "@/shared/lib/haptics";
import { ease, riseItem, spring, stagger } from "@/shared/lib/motion";
import { markOnboardingSeen } from "@/shared/lib/seenOnboarding";
import { Button } from "@/shared/ui";
import { MockCheckin, MockProfile, MockRooms } from "./mocks";
import styles from "./Onboarding.module.css";

export type OnboardingProps = {
  open: boolean;
  onClose: () => void;
};

export function Onboarding({ open, onClose }: OnboardingProps) {
  const reduce = useReducedMotion();
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const seenUpTo = useRef(0);
  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const x = useMotionValue(0);

  useEffect(() => {
    if (open) {
      setIndex(0);
      seenUpTo.current = 0;
    }
  }, [open]);

  seenUpTo.current = Math.max(seenUpTo.current, index);

  useLayoutEffect(() => {
    if (!viewportEl) {
      return;
    }
    setWidth(viewportEl.clientWidth);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setWidth(entry.contentRect.width);
      }
    });
    ro.observe(viewportEl);
    return () => ro.disconnect();
  }, [viewportEl]);

  useEffect(() => {
    if (!width) {
      return;
    }
    const controls = animate(x, -index * width, reduce ? { duration: 0 } : spring.heavy);
    return () => controls.stop();
  }, [index, width, reduce, x]);

  const slides: Array<{
    key: string;
    title: string;
    body: string;
    steps: readonly string[];
    art: ReactNode;
  }> = [
    {
      key: "welcome",
      title: t.onboarding.welcomeTitle,
      body: t.onboarding.welcomeBody,
      steps: t.onboarding.welcomeSteps,
      art: <WelcomeArt active={index === 0} />,
    },
    {
      key: "rooms",
      title: t.onboarding.roomsTitle,
      body: t.onboarding.roomsBody,
      steps: t.onboarding.roomsSteps,
      art: <MockRooms active={index === 1} />,
    },
    {
      key: "checkin",
      title: t.onboarding.checkinTitle,
      body: t.onboarding.checkinBody,
      steps: t.onboarding.checkinSteps,
      art: <MockCheckin active={index === 2} />,
    },
    {
      key: "profile",
      title: t.onboarding.profileTitle,
      body: t.onboarding.profileBody,
      steps: t.onboarding.profileSteps,
      art: <MockProfile active={index === 3} />,
    },
    {
      key: "pwa",
      title: t.onboarding.pwaTitle,
      body: t.onboarding.pwaBody,
      steps: t.onboarding.pwaSteps,
      art: <PwaArt active={index === 4} />,
    },
  ];
  const last = index === slides.length - 1;

  const close = () => {
    markOnboardingSeen();
    onClose();
  };

  const goTo = (next: number) => {
    const clamped = Math.min(slides.length - 1, Math.max(0, next));
    if (clamped !== index) {
      hapticSelection();
      setIndex(clamped);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.layer}
          role="dialog"
          aria-modal="true"
          aria-label={t.onboarding.welcomeTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.06 }}
          transition={{ duration: 0.4, ease: ease.exit }}
        >
          <div className={styles.top}>
            <button
              type="button"
              className={cx(styles.skip, last && styles.skipHidden)}
              onClick={close}
              tabIndex={last ? -1 : 0}
            >
              {t.onboarding.skip}
            </button>
          </div>

          <div className={styles.viewport} ref={setViewportEl}>
            <motion.div
              className={styles.track}
              style={{ x }}
              drag={reduce ? false : "x"}
              dragConstraints={{ left: -(slides.length - 1) * width, right: 0 }}
              dragElastic={0.08}
              dragMomentum={false}
              onDragEnd={(_, info) => {
                const base = -index * width;
                const delta = x.get() - base;
                const dir =
                  delta < -width * 0.2 || info.velocity.x < -500
                    ? 1
                    : delta > width * 0.2 || info.velocity.x > 500
                      ? -1
                      : 0;
                const nextIndex = Math.min(slides.length - 1, Math.max(0, index + dir));
                if (nextIndex === index) {
                  animate(x, base, spring.heavy);
                } else {
                  goTo(nextIndex);
                }
              }}
            >
              {slides.map((slide, i) => (
                <motion.div
                  key={slide.key}
                  className={styles.slide}
                  aria-hidden={i !== index}
                  inert={i !== index}
                  variants={stagger(0.09)}
                  initial="hidden"
                  animate={i <= seenUpTo.current ? "visible" : "hidden"}
                >
                  <motion.div className={styles.art} variants={riseItem}>
                    {slide.art}
                  </motion.div>
                  <motion.h2 className={styles.title} variants={riseItem}>
                    {slide.title}
                  </motion.h2>
                  <motion.p className={styles.body} variants={riseItem}>
                    {slide.body}
                  </motion.p>
                  <motion.ol className={styles.steps} variants={stagger(0.06)}>
                    {slide.steps.map((step, stepIndex) => (
                      <motion.li key={step} variants={riseItem}>
                        <span>{stepIndex + 1}</span>
                        {step}
                      </motion.li>
                    ))}
                  </motion.ol>
                </motion.div>
              ))}
            </motion.div>
          </div>

          <div className={styles.dots} aria-hidden="true">
            {slides.map((slide, i) => (
              <motion.span
                key={slide.key}
                className={styles.dot}
                animate={{ scale: i === index ? 1.55 : 1, opacity: i === index ? 1 : 0.35 }}
                transition={reduce ? { duration: 0 } : spring.snappy}
              />
            ))}
          </div>

          <Button
            block
            onClick={() => {
              if (last) {
                hapticNotify("success");
                close();
              } else {
                goTo(index + 1);
              }
            }}
          >
            {last ? t.onboarding.start : t.onboarding.next}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Floating({
  className,
  duration,
  delay = 0,
  active,
  children,
}: {
  className?: string;
  duration: number;
  delay?: number;
  active: boolean;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={className}
      animate={active && !reduce ? { y: [0, -7, 0] } : undefined}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.span>
  );
}

function WelcomeArt({ active }: { active: boolean }) {
  return (
    <div className={styles.welcomeArt} aria-hidden="true">
      <Floating className={styles.welcomeTile} duration={3.4} active={active}>
        <IconDumbbell size={52} />
      </Floating>
      <Floating
        className={cx(styles.welcomeMini, styles.welcomeFire)}
        duration={2.8}
        delay={0.4}
        active={active}
      >
        <IconFire size={22} />
      </Floating>
      <Floating
        className={cx(styles.welcomeMini, styles.welcomeSpark)}
        duration={3.1}
        delay={0.9}
        active={active}
      >
        <IconSparkles size={22} />
      </Floating>
    </div>
  );
}

function PwaArt({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const animated = active && !reduce;
  return (
    <div className={styles.pwaArt} aria-hidden="true">
      <motion.span
        className={styles.pwaHalo}
        animate={animated ? { scale: [0.88, 1.12], opacity: [0.5, 0] } : undefined}
        transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
      />
      <motion.span
        className={styles.pwaTile}
        animate={animated ? { y: [0, -7, 0], rotate: [0, -1.5, 1.5, 0] } : undefined}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <IconDumbbell size={44} />
        <span className={styles.pwaWordmark}>BuddyGym</span>
      </motion.span>
      <Floating className={cx(styles.pwaMini, styles.pwaDownload)} duration={2.7} active={active}>
        <IconDownload size={21} />
      </Floating>
      <Floating
        className={cx(styles.pwaMini, styles.pwaBell)}
        duration={3}
        delay={0.5}
        active={active}
      >
        <IconBell size={20} />
      </Floating>
      <Floating
        className={cx(styles.pwaMini, styles.pwaTelegram)}
        duration={3.3}
        delay={0.9}
        active={active}
      >
        <IconTelegram size={20} />
      </Floating>
    </div>
  );
}
