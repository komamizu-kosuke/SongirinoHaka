/**
 * お参り回数・前回のお参り・連続日数のテスト
 * 日付は端末の時刻（ローカル時刻）で作る
 */

import type { VisitLog } from '../Src/Domain/Grave';
import {
  countVisits,
  diffDays,
  getDisplayStreak,
  getLastVisitAt,
  toDateKey,
  updateStreakOnVisit,
  type StreakState,
} from '../Src/Domain/VisitStats';
import { fromJst } from '../Src/Domain/JapanTime';

// 月は 1〜12 で書く
const local = (y: number, m: number, d: number, h = 12, min = 0) => fromJst(y, m, d, h, min);

const NONE: StreakState = { streakDays: 0, lastVisitDate: null };

// 日付の並びの順にお参りしたときの連続日数の記録
function visitAll(dates: Date[], start: StreakState = NONE): StreakState {
  return dates.reduce((s, d) => updateStreakOnVisit(s, d), start);
}

describe('お参り回数と前回のお参り', () => {
  const logs: VisitLog[] = [
    { id: '1', graveId: 'a', visitedAt: 100 },
    { id: '2', graveId: 'b', visitedAt: 200 },
    { id: '3', graveId: 'a', visitedAt: 300 },
    { id: '4', graveId: 'a', visitedAt: 250 },
  ];

  test('墓ごとの回数', () => {
    expect(countVisits(logs, 'a')).toBe(3);
    expect(countVisits(logs, 'b')).toBe(1);
    expect(countVisits(logs, 'c')).toBe(0);
  });

  test('前回のお参りは、その墓のログのうち最新の日時（並び順に関係なく）', () => {
    expect(getLastVisitAt(logs, 'a')).toBe(300);
    expect(getLastVisitAt(logs, 'b')).toBe(200);
    expect(getLastVisitAt(logs, 'c')).toBeNull();
  });
});

describe('日付の扱い', () => {
  test('日付は端末の時刻の0時で区切る', () => {
    expect(toDateKey(local(2026, 11, 29, 23, 59))).toBe('2026-11-29');
    expect(toDateKey(local(2026, 11, 30, 0, 0))).toBe('2026-11-30');
  });

  test.each([
    ['2026-11-29', '2026-11-30', 1],
    ['2026-01-31', '2026-02-01', 1],
    ['2026-12-31', '2027-01-01', 1],
    ['2028-02-28', '2028-02-29', 1],
    ['2028-02-29', '2028-03-01', 1],
    ['2027-02-28', '2027-03-01', 1],
    ['2026-03-01', '2026-03-31', 30],
  ])('%s → %s は %i日', (a, b, expected) => {
    expect(diffDays(a, b)).toBe(expected);
  });
});

describe('連続日数の更新（お参りしたとき）', () => {
  test('はじめてのお参りは1日', () => {
    expect(updateStreakOnVisit(NONE, local(2026, 11, 29))).toEqual({
      streakDays: 1,
      lastVisitDate: '2026-11-29',
    });
  });

  test('同じ日に何回お参りしても増えない', () => {
    const s = visitAll([local(2026, 11, 29, 8), local(2026, 11, 29, 21), local(2026, 11, 29, 23, 59)]);
    expect(s.streakDays).toBe(1);
  });

  test('日をまたぐ（23:59 → 翌0:00）と1増える', () => {
    const s = visitAll([local(2026, 11, 29, 23, 59), local(2026, 11, 30, 0, 0)]);
    expect(s).toEqual({ streakDays: 2, lastVisitDate: '2026-11-30' });
  });

  test('月をまたいでも続く（1/31 → 2/1、4/30 → 5/1）', () => {
    expect(visitAll([local(2026, 1, 30), local(2026, 1, 31), local(2026, 2, 1)]).streakDays).toBe(3);
    expect(visitAll([local(2026, 4, 30), local(2026, 5, 1)]).streakDays).toBe(2);
  });

  test('年をまたいでも続く（12/31 → 1/1）', () => {
    const s = visitAll([local(2026, 12, 30), local(2026, 12, 31), local(2027, 1, 1)]);
    expect(s).toEqual({ streakDays: 3, lastVisitDate: '2027-01-01' });
  });

  test('うるう年の2月29日をはさんでも続く（2/28 → 2/29 → 3/1）', () => {
    const s = visitAll([local(2028, 2, 28), local(2028, 2, 29), local(2028, 3, 1)]);
    expect(s).toEqual({ streakDays: 3, lastVisitDate: '2028-03-01' });
  });

  test('うるう年で2月29日を飛ばすと途切れる（2/28 → 3/1）', () => {
    expect(visitAll([local(2028, 2, 28), local(2028, 3, 1)]).streakDays).toBe(1);
  });

  test('うるう年でない年は 2/28 → 3/1 が続いている', () => {
    expect(visitAll([local(2027, 2, 28), local(2027, 3, 1)]).streakDays).toBe(2);
  });

  test('1日あけると1からやり直し', () => {
    const s = visitAll([local(2026, 11, 27), local(2026, 11, 28), local(2026, 11, 30)]);
    expect(s).toEqual({ streakDays: 1, lastVisitDate: '2026-11-30' });
  });

  test('端末の時刻が過去に戻っても、増えも減りもしない', () => {
    const s = visitAll([local(2026, 11, 29), local(2026, 11, 28)]);
    expect(s).toEqual({ streakDays: 1, lastVisitDate: '2026-11-29' });
  });
});

describe('画面に出す連続日数', () => {
  const state: StreakState = { streakDays: 5, lastVisitDate: '2026-11-29' };

  test('まだ一度もお参りしていなければ 0', () => {
    expect(getDisplayStreak(NONE, local(2026, 11, 29))).toBe(0);
  });

  test('今日お参りしていれば、今日までの日数', () => {
    expect(getDisplayStreak(state, local(2026, 11, 29, 23, 59))).toBe(5);
  });

  test('今日まだでも、昨日お参りしていれば、昨日までの日数を出し続ける', () => {
    expect(getDisplayStreak(state, local(2026, 11, 30, 0, 0))).toBe(5);
    expect(getDisplayStreak(state, local(2026, 11, 30, 23, 59))).toBe(5);
  });

  test('昨日までの日数を出している日にお参りすると、1増える', () => {
    const next = updateStreakOnVisit(state, local(2026, 11, 30, 7));
    expect(getDisplayStreak(next, local(2026, 11, 30, 8))).toBe(6);
  });

  test('最後のお参りが一昨日以前なら 0', () => {
    expect(getDisplayStreak(state, local(2026, 12, 1, 0, 0))).toBe(0);
    expect(getDisplayStreak(state, local(2027, 1, 1))).toBe(0);
  });

  test('月・年・うるう日をまたいだ翌日も、昨日扱いで続いている', () => {
    expect(getDisplayStreak({ streakDays: 3, lastVisitDate: '2026-01-31' }, local(2026, 2, 1))).toBe(3);
    expect(getDisplayStreak({ streakDays: 3, lastVisitDate: '2026-12-31' }, local(2027, 1, 1))).toBe(3);
    expect(getDisplayStreak({ streakDays: 3, lastVisitDate: '2028-02-29' }, local(2028, 3, 1))).toBe(3);
    expect(getDisplayStreak({ streakDays: 3, lastVisitDate: '2028-02-28' }, local(2028, 3, 1))).toBe(0);
  });
});
