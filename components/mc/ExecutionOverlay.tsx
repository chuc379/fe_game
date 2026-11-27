'use client';

import { useEffect, useRef } from 'react';
import { playExecutionSound } from '@/lib/executionSound';
import styles from './ExecutionOverlay.module.css';

interface ExecutionOverlayProps {
  /** Names of the players executed this round */
  names: string[];
  /** "player" shows a personal game-over message */
  variant?: 'mc' | 'player';
  /** Called when the overlay should disappear (click / timeout) */
  onDismiss?: () => void;
  /** Auto dismiss delay in ms (0 disables auto dismiss) */
  autoHideMs?: number;
}

export default function ExecutionOverlay({
  names,
  variant = 'mc',
  onDismiss,
  autoHideMs = 6500,
}: ExecutionOverlayProps) {
  const cleanNames = names.filter(Boolean);
  const signature = cleanNames.join('|');
  const playedRef = useRef('');

  // Play the execution sting once per new set of names.
  useEffect(() => {
    if (!signature || signature === playedRef.current) return;
    playedRef.current = signature;
    playExecutionSound();
  }, [signature]);

  useEffect(() => {
    if (!onDismiss || autoHideMs <= 0) return;
    const timer = setTimeout(onDismiss, autoHideMs);
    return () => clearTimeout(timer);
    // signature is included so a new execution restarts the timer
  }, [onDismiss, autoHideMs, signature]);

  const title = variant === 'player' ? 'Bạn đã bị xử tử' : 'Tử hình';
  const subtitle =
    variant === 'player'
      ? 'Bạn đã hết điểm sinh mệnh — giờ chỉ còn là khán giả'
      : 'Hết điểm sinh mệnh';

  return (
    <div
      className={styles.backdrop}
      role="alertdialog"
      aria-label={title}
      onClick={onDismiss}
    >
      <div className={styles.vignette} />
      <div className={styles.stamp}>{title}</div>

      <div className={styles.sceneRow}>
        {cleanNames.map((name, index) => {
          const sceneDelay = 0.08 + index * 0.12;
          const hoistDelay = 0.3 + index * 0.12;
          const struggleDelay = 1.25 + index * 0.12;

          return (
            <div
              key={`${name}-${index}`}
              className={styles.scene}
              style={{ animationDelay: `${sceneDelay}s` }}
            >
              <div className={styles.gallows} aria-hidden="true">
                <span className={styles.post} />
                <span className={styles.beam} />
                <span
                  className={styles.rope}
                  style={{ animationDelay: `${hoistDelay}s` }}
                />
                <span
                  className={styles.noose}
                  style={{ animationDelay: `${hoistDelay}s` }}
                />

                <div
                  className={styles.figure}
                  style={{ animationDelay: `${hoistDelay}s` }}
                >
                  <div
                    className={styles.figureInner}
                    style={{ animationDelay: `${struggleDelay}s` }}
                  >
                    <span className={styles.head} />
                    <span className={styles.body} />
                    <span
                      className={`${styles.limb} ${styles.armLeft}`}
                      style={{ animationDelay: `${struggleDelay}s` }}
                    />
                    <span
                      className={`${styles.limb} ${styles.armRight}`}
                      style={{ animationDelay: `${struggleDelay}s` }}
                    />
                    <span
                      className={`${styles.limb} ${styles.legLeft}`}
                      style={{ animationDelay: `${struggleDelay}s` }}
                    />
                    <span
                      className={`${styles.limb} ${styles.legRight}`}
                      style={{ animationDelay: `${struggleDelay}s` }}
                    />
                  </div>
                </div>
              </div>

              <div
                className={styles.name}
                title={name}
                style={{ animationDelay: `${hoistDelay + 0.4}s` }}
              >
                {name}
              </div>
            </div>
          );
        })}
      </div>

      <p className={styles.sub}>{subtitle}</p>

      {onDismiss && (
        <button
          type="button"
          className={styles.dismiss}
          onClick={(event) => {
            event.stopPropagation();
            onDismiss();
          }}
        >
          Tiếp tục
        </button>
      )}
    </div>
  );
}
