/**
 * お参り（画面4）と供養で共通の、お鈴・余韻のバー・中断の動き
 * 終わったときの処理（お参りの記録、墓の削除）は、まったく別のものなので、それぞれの画面に書く
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing } from 'react-native';
import { vibrateBell } from '../Audio/Haptics';
import { playSe } from '../Audio/Se';

/**
 * お鈴を鳴らしてからの進み具合（バーと秒数）
 * durationMs：バーが端まで伸びる時間
 * counting：秒数を数える間だけ true にする
 */
export function useRitualProgress(durationMs: number, counting: boolean) {
  const totalSeconds = durationMs / 1000;
  const progress = useRef(new Animated.Value(0)).current;
  const startedAt = useRef<number | null>(null);
  const [seconds, setSeconds] = useState(0);

  // お鈴を鳴らし、バーを伸ばし始める
  const ringBell = useCallback(() => {
    // 効果音がオフなら鳴らさない（playSe の中で確かめる）。振動はそのまま。鳴っている間はBGMを下げる
    playSe('bell');
    vibrateBell();
    startedAt.current = Date.now();
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [progress, durationMs]);

  // 最後まで終わった。秒数を最後の値にする
  const finish = useCallback(() => {
    startedAt.current = null;
    setSeconds(totalSeconds);
  }, [totalSeconds]);

  // 秒数だけを0に戻す（バーは、次にお鈴が鳴ったときに0から伸びる）
  const resetSeconds = useCallback(() => setSeconds(0), []);

  // バーも秒数も0に戻す
  const reset = useCallback(() => {
    progress.stopAnimation();
    progress.setValue(0);
    startedAt.current = null;
    setSeconds(0);
  }, [progress]);

  // 秒数の表示（例：3 / 5秒）
  useEffect(() => {
    if (!counting) {
      return;
    }
    const timer = setInterval(() => {
      if (startedAt.current !== null) {
        setSeconds(Math.min(totalSeconds, Math.floor((Date.now() - startedAt.current) / 1000)));
      }
    }, 200);
    return () => clearInterval(timer);
  }, [counting, totalSeconds]);

  return { progress, seconds, totalSeconds, ringBell, finish, resetSeconds, reset };
}

// アプリを離れたら、途中のお参り・供養をやめる（画面を離れたときは、それぞれの画面の useFocusEffect でやめる）
export function useCancelOnAppLeave(cancel: () => void): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', st => {
      if (st !== 'active') {
        cancel();
      }
    });
    return () => sub.remove();
  }, [cancel]);
}
