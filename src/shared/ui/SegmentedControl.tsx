import { motion } from "motion/react";
import { useId } from "react";
import { cx } from "@/shared/lib/cx";
import { hapticSelection } from "@/shared/lib/haptics";
import styles from "./SegmentedControl.module.css";

export type SegmentedControlProps<K extends string> = {
  options: ReadonlyArray<{ key: K; label: string }>;
  value: K;
  onChange: (key: K) => void;
  className?: string;
  ariaLabel?: string;
};

export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: SegmentedControlProps<K>) {
  // two controls on one screen would share a layoutId and slide the thumb between them
  const thumbId = useId();
  return (
    <div className={cx(styles.control, className)} role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => {
        const isActive = option.key === value;
        return (
          // biome-ignore lint/a11y/useSemanticElements: standard ARIA radiogroup-of-buttons pattern
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={isActive}
            className={cx(styles.option, isActive && styles.active)}
            onClick={() => {
              if (!isActive) {
                hapticSelection();
                onChange(option.key);
              }
            }}
          >
            {isActive && (
              <motion.span
                layoutId={thumbId}
                className={styles.thumb}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className={styles.label}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
