/**
 * お参り回数・前回のお参り・連続日数の計算
 *
 * 連続日数の決まり（日付の区切りは日本時間の0時）
 * - 今日お参りしていれば、今日まで続いている日数
 * - 今日まだでも、昨日お参りしていれば、昨日までの日数を出し続ける（今日お参りすると1増える）
 * - 最後のお参りが一昨日以前なら 0
 * 連続日数はアプリ設定（streakDays・lastVisitDate）に持つ。墓じまいでログが消えても、連続日数は消えない。
 */

import type { VisitLog } from './Grave';
import { toJstParts } from './JapanTime';

// その墓のお参り回数
export function countVisits(logs: readonly VisitLog[], graveId: string): number {
  return logs.reduce((n, l) => (l.graveId === graveId ? n + 1 : n), 0);
}

// その墓の前回のお参り日時。まだなら null
export function getLastVisitAt(
  logs: readonly VisitLog[],
  graveId: string,
): number | null {
  let last: number | null = null;
  for (const l of logs) {
    if (l.graveId === graveId && (last === null || l.visitedAt > last)) {
      last = l.visitedAt;
    }
  }
  return last;
}

// 日本時間での日付を「2026-11-29」の形にする
export function toDateKey(date: Date): string {
  const p = toJstParts(date);
  const y = p.year;
  const m = String(p.month).padStart(2, '0');
  const d = String(p.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 「2026-11-29」の形が正しいか
export function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// 2つの日付の差（日数）。b − a。夏時間などの影響を受けないよう、暦の上の日付だけで数える
export function diffDays(a: string, b: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}

// 連続日数の記録
export type StreakState = {
  streakDays: number;
  // 最後にお参りした日（toDateKey の形）。まだなら null
  lastVisitDate: string | null;
};

// お参りが完了したときに、新しい連続日数の記録を求める
export function updateStreakOnVisit(
  state: StreakState,
  visitedAt: Date,
): StreakState {
  const today = toDateKey(visitedAt);
  if (state.lastVisitDate === null || !isDateKey(state.lastVisitDate)) {
    return { streakDays: 1, lastVisitDate: today };
  }
  const gap = diffDays(state.lastVisitDate, today);
  if (gap <= 0) {
    // 今日はもうお参り済み（または端末の時刻が戻った）：増やさない
    return {
      streakDays: Math.max(1, state.streakDays),
      lastVisitDate: gap === 0 ? today : state.lastVisitDate,
    };
  }
  if (gap === 1) {
    return { streakDays: state.streakDays + 1, lastVisitDate: today };
  }
  return { streakDays: 1, lastVisitDate: today };
}

// 画面に出す連続日数
export function getDisplayStreak(state: StreakState, now: Date): number {
  if (state.lastVisitDate === null || !isDateKey(state.lastVisitDate)) {
    return 0;
  }
  const gap = diffDays(state.lastVisitDate, toDateKey(now));
  // 今日（0）か昨日（1）なら続いている。端末の時刻が戻った場合（負）も続いている扱い
  return gap <= 1 ? state.streakDays : 0;
}
