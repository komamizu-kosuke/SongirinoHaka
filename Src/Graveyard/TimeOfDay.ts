/**
 * 時間帯の判定（アプリの中で、時間帯の判定はここだけで行う）
 * 昼 6:00〜16:59 / 夕焼け 17:00〜18:59 / 夜 19:00〜翌5:59（いつも日本時間で決める）
 */

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { atJstTime, toJstParts } from '../Domain/JapanTime';
import { useTimeOfDayStore } from '../Store/TimeOfDayStore';

export type TimeOfDay = 'day' | 'dusk' | 'night';

export const TIME_OF_DAY_LIST: readonly TimeOfDay[] = ['day', 'dusk', 'night'];

// 画面に出す時間帯の名前
export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  day: '昼',
  dusk: '夕焼け',
  night: '夜',
};

// 時刻（日本時間）から時間帯を決める
export function getTimeOfDay(date: Date): TimeOfDay {
  const hour = toJstParts(date).hour;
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

// 時刻を「22:14」の形にする（日本時間）
export function formatClock(date: Date): string {
  const p = toJstParts(date);
  const h = String(p.hour).padStart(2, '0');
  const m = String(p.minute).padStart(2, '0');
  return `${h}:${m}`;
}

// 次の分の切り替わりまでのミリ秒
export function msUntilNextMinute(now: Date): number {
  const p = toJstParts(now);
  return 60000 - (p.second * 1000 + p.millisecond);
}

/**
 * 開発時の「時刻を指定する」用：今日（日本時間）の h:m:s を「今」にするための、端末の時刻とのずれ（ミリ秒）
 */
export function offsetForClock(realNow: Date, h: number, m: number, s = 0): number {
  return atJstTime(realNow, h, m, s).getTime() - realNow.getTime();
}

// アプリの中の「今」（端末の時刻＋開発時のずれ。本番ではずれは常に0）
export function getAppNow(offsetMs: number = useTimeOfDayStore.getState().offsetMs): Date {
  return new Date(Date.now() + offsetMs);
}

/**
 * 時計を進める。アプリ全体で1か所（App）だけで呼ぶ
 * 分が変わるたびと、アプリが前面に戻ったときと、開発時に時刻を指定したときに、今の時刻を取り直す
 */
export function useTimeOfDayTicker(): void {
  const offsetMs = useTimeOfDayStore(s => s.offsetMs);

  useEffect(() => {
    const { setNow } = useTimeOfDayStore.getState();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // 次の分の切り替わりに合わせて更新する
    const schedule = () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        setNow(getAppNow(offsetMs));
        schedule();
      }, msUntilNextMinute(getAppNow(offsetMs)) + 50);
    };

    setNow(getAppNow(offsetMs));
    schedule();

    // バックグラウンドから戻ったときは、すぐに時刻を取り直す
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setNow(getAppNow(offsetMs));
        schedule();
      }
    });

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      subscription.remove();
    };
  }, [offsetMs]);
}
/**
 * 今の時刻と時間帯を返す（どの画面からも同じ値になる）
 */
export function useTimeOfDay(): { now: Date; timeOfDay: TimeOfDay } {
  const now = useTimeOfDayStore(s => s.now);
  const override = useTimeOfDayStore(s => s.override);
  return { now, timeOfDay: resolveTimeOfDay(now, override) };
}
