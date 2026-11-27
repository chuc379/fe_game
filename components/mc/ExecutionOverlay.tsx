'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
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
  autoHideMs = 12000,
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

  // Keep large groups on one projector screen: the more gallows, the smaller
  // each scene. The CSS multiplies this by the MC/player base scale.
  const countScale =
    variant !== 'mc'
      ? 1
      : cleanNames.length <= 4
        ? 1
        : cleanNames.length <= 6
          ? 0.92
          : cleanNames.length <= 8
            ? 0.84
            : 0.76;

  return (
    <div
      className={`${styles.backdrop} ${
        variant === 'mc' ? styles.backdropMc : styles.backdropPlayer
      }`}
      style={{ '--count-scale': countScale } as CSSProperties}
      role="alertdialog"
      aria-label={title}
      onClick={onDismiss}
    >
      <div className={styles.vignette} />
      <div className={styles.stamp}>{title}</div>

      <div className={styles.sceneRow}>
        {cleanNames.map((name, index) => (
          <div key={`${name}-${index}`} className={styles.scene}>
            <div className={styles.gallows} aria-hidden="true">
              <div className={styles.gallowsInner}>
                <span className={styles.post} />
                <span className={styles.beam} />
                <span className={styles.rope} />
                <span className={styles.noose} />

                <div className={styles.figure}>
                  <div className={styles.figureInner}>
                    <span className={styles.head} />
                    <span className={styles.body} />
                    <span className={`${styles.limb} ${styles.armLeft}`} />
                    <span className={`${styles.limb} ${styles.armRight}`} />
                    <span className={`${styles.limb} ${styles.legLeft}`} />
                    <span className={`${styles.limb} ${styles.legRight}`} />
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.name} title={name}>
              {name}
            </div>
          </div>
        ))}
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
