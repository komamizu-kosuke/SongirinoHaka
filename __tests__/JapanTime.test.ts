/**
 * 日本時間の扱いのテスト（端末のタイムゾーンに関係なく、いつも日本時間になること）
 * 時刻は世界共通の時刻（UTC）で与えて確かめる
 */

import { atJstTime, fromJst, toJstParts } from '../Src/Domain/JapanTime';
import { formatDateTime } from '../Src/Domain/Format';
import { toDateKey } from '../Src/Domain/VisitStats';
import { formatClock, getTimeOfDay } from '../Src/Graveyard/TimeOfDay';

describe('JapanTime', () => {
  test('UTC 11:27 は日本時間の 20:27', () => {
    const utc = Date.UTC(2026, 10, 29, 11, 27);
    expect(toJstParts(utc)).toMatchObject({ year: 2026, month: 11, day: 29, hour: 20, minute: 27 });
    expect(formatDateTime(utc)).toBe('2026/11/29 20:27');
    expect(formatClock(new Date(utc))).toBe('20:27');
    expect(getTimeOfDay(new Date(utc))).toBe('night');
  });

  test('日付の区切りは日本時間の0時（UTC 15:00）', () => {
    expect(toDateKey(new Date(Date.UTC(2026, 10, 29, 14, 59)))).toBe('2026-11-29');
    expect(toDateKey(new Date(Date.UTC(2026, 10, 29, 15, 0)))).toBe('2026-11-30');
  });

  test('fromJst と toJstParts は往復で一致する', () => {
    const d = fromJst(2026, 1, 1, 0, 5, 30, 250);
    expect(d.getTime()).toBe(Date.UTC(2025, 11, 31, 15, 5, 30, 250));
    expect(toJstParts(d)).toEqual({ year: 2026, month: 1, day: 1, hour: 0, minute: 5, second: 30, millisecond: 250 });
  });

  test('atJstTime は、日本時間で同じ日の指定時刻にする', () => {
    // 日本時間 11/30 08:00（UTC 11/29 23:00）の日の 17:00 は、日本時間 11/30 17:00
    const base = new Date(Date.UTC(2026, 10, 29, 23, 0));
    expect(atJstTime(base, 17, 0).getTime()).toBe(fromJst(2026, 11, 30, 17, 0).getTime());
  });
});
