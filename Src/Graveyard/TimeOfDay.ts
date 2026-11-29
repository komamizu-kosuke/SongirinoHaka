/**
 * 時間帯の判定（アプリの中で、時間帯の判定はここだけで行う）
 * 昼 6:00〜16:59 / 夕焼け 17:00〜18:59 / 夜 19:00〜翌5:59
 */

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useTimeOfDayStore } from '../Store/TimeOfDayStore';

export type TimeOfDay = 'day' | 'dusk' | 'night';

export const TIME_OF_DAY_LIST: readonly TimeOfDay[] = ['day', 'dusk', 'night'];

// 画面に出す時間帯の名前
export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  day: '昼',
  dusk: '夕焼け',
  night: '夜',
};

// 端末の時刻から時間帯を決める
export function getTimeOfDay(date: Date): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 6 && hour < 17) {
    return 'day';
  }
  if (hour >= 17 && hour < 19) {
    return 'dusk';
  }
  return 'night';
}

// 手動の選択があればそれを、なければ時刻から決めた時間帯を返す
export function resolveTimeOfDay(
  now: Date,
  override: TimeOfDay | null,
): TimeOfDay {
  return override ?? getTimeOfDay(now);
}

// 時刻を「22:14」の形にする
export function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * 時計を進める。アプリ全体で1か所（App）だけで呼ぶ
 * 分が変わるたびと、アプリが前面に戻ったときに、今の時刻を取り直す
 */
export function useTimeOfDayTicker(): void {
  useEffect(() => {
    const { setNow } = useTimeOfDayStore.getState();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // 次の分の切り替わりに合わせて更新する
    const schedule = () => {
      if (timer) {
        clearTimeout(timer);
      }
      const current = new Date();
      const wait =
        60000 - (current.getSeconds() * 1000 + current.getMilliseconds());
      timer = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, wait + 50);
    };

    setNow(new Date());
    schedule();

    // バックグラウンドから戻ったときは、すぐに時刻を取り直す
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setNow(new Date());
        schedule();
      }
    });

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      subscription.remove();
    };
  }, []);
}

/**
 * 今の時刻と時間帯を返す（どの画面からも同じ値になる）
 */
export function useTimeOfDay(): { now: Date; timeOfDay: TimeOfDay } {
  const now = useTimeOfDayStore(s => s.now);
  const override = useTimeOfDayStore(s => s.override);
  return { now, timeOfDay: resolveTimeOfDay(now, override) };
}
