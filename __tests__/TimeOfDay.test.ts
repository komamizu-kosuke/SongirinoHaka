/**
 * 時間帯の判定と、自動／手動の切り替えのテスト
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  formatClock,
  getAppNow,
  getTimeOfDay,
  msUntilNextMinute,
  offsetForClock,
  resolveTimeOfDay,
  useTimeOfDay,
  useTimeOfDayTicker,
} from '../Src/Graveyard/TimeOfDay';
import { useTimeOfDayStore } from '../Src/Store/TimeOfDayStore';
import { fromJst } from '../Src/Domain/JapanTime';

// 端末の時刻の h:m を作る
const at = (h: number, m: number) => fromJst(2026, 11, 29, h, m, 0);

describe('getTimeOfDay：時間帯の境界', () => {
  test.each([
    [5, 59, 'night'],
    [6, 0, 'day'],
    [16, 59, 'day'],
    [17, 0, 'dusk'],
    [18, 59, 'dusk'],
    [19, 0, 'night'],
    [23, 59, 'night'],
    [0, 0, 'night'],
  ])('%i:%i は %s', (h, m, expected) => {
    expect(getTimeOfDay(at(h, m))).toBe(expected);
  });
});

describe('resolveTimeOfDay：手動の選択があれば優先する', () => {
  test('手動なしなら時刻で決まる', () => {
    expect(resolveTimeOfDay(at(12, 0), null)).toBe('day');
  });
  test('手動ありなら時刻に関係なくその時間帯', () => {
    expect(resolveTimeOfDay(at(12, 0), 'night')).toBe('night');
  });
});

describe('時間帯の状態：最後の操作が残る', () => {
  beforeEach(() => {
    useTimeOfDayStore.setState({ now: at(12, 0), override: null });
  });

  test('ボタンを続けて押すと、最後に押したものが残る', () => {
    const { setOverride } = useTimeOfDayStore.getState();
    setOverride('day');
    setOverride('dusk');
    setOverride('night');
    setOverride('dusk');
    expect(useTimeOfDayStore.getState().override).toBe('dusk');
  });

  test('手動で選んだあとに自動の時計が進んでも、手動の選択は消えない', () => {
    const { setOverride, setNow } = useTimeOfDayStore.getState();
    setOverride('night');
    setNow(at(17, 0));
    const s = useTimeOfDayStore.getState();
    expect(resolveTimeOfDay(s.now, s.override)).toBe('night');
  });

  test('「自動」に戻すと、その時点の時刻で決まる', () => {
    const { setOverride, setNow } = useTimeOfDayStore.getState();
    setOverride('night');
    setNow(at(17, 30));
    setOverride(null);
    const s = useTimeOfDayStore.getState();
    expect(resolveTimeOfDay(s.now, s.override)).toBe('dusk');
  });

  test('自動のまま時刻が境界をまたぐと、時間帯が切り替わる', () => {
    const { setNow } = useTimeOfDayStore.getState();
    setNow(at(16, 59));
    let s = useTimeOfDayStore.getState();
    expect(resolveTimeOfDay(s.now, s.override)).toBe('day');
    setNow(at(17, 0));
    s = useTimeOfDayStore.getState();
    expect(resolveTimeOfDay(s.now, s.override)).toBe('dusk');
  });
});

describe('端末のローカル時刻で判定する', () => {
  test('時刻の表示は getHours / getMinutes（ローカル時刻）', () => {
    expect(formatClock(at(10, 51))).toBe('10:51');
    expect(formatClock(at(0, 5))).toBe('00:05');
  });
});

describe('時刻を指定する（開発用）', () => {
  test('次の分の切り替わりまで', () => {
    expect(msUntilNextMinute(fromJst(2026, 11, 29, 5, 59, 50, 0))).toBe(10000);
    expect(msUntilNextMinute(fromJst(2026, 11, 29, 5, 59, 0, 0))).toBe(60000);
  });

  test('指定した時刻になるずれ', () => {
    const real = fromJst(2026, 11, 29, 10, 0, 0, 0);
    const offset = offsetForClock(real, 5, 59, 50);
    const shown = new Date(real.getTime() + offset);
    expect([shown.getHours(), shown.getMinutes(), shown.getSeconds()]).toEqual([5, 59, 50]);
  });

  test('ずれが0なら端末の時刻のまま', () => {
    const before = Date.now();
    const now = getAppNow(0).getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now - before).toBeLessThan(1000);
  });
});

describe('アプリを開いたまま境目を越えると、時間帯が切り替わる', () => {
  // 時計を動かし、今の時間帯を外に知らせるだけの部品
  let seen: string[] = [];
  function Probe() {
    useTimeOfDayTicker();
    const { timeOfDay, now } = useTimeOfDay();
    seen.push(`${timeOfDay} ${formatClock(now)}`);
    return null;
  }

  beforeEach(() => {
    seen = [];
    jest.useFakeTimers();
    jest.setSystemTime(fromJst(2026, 11, 29, 10, 0, 0, 0));
    useTimeOfDayStore.setState({ override: null, offsetMs: 0, now: new Date() });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test.each([
    [5, 59, 'night', 'day', '06:00'],
    [16, 59, 'day', 'dusk', '17:00'],
    [18, 59, 'dusk', 'night', '19:00'],
  ])('%i:%i:50 から10秒進むと切り替わる', async (h, m, before, after, clock) => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      useTimeOfDayStore.getState().setOffsetMs(offsetForClock(new Date(), h, m, 50));
      renderer = ReactTestRenderer.create(React.createElement(Probe));
    });
    expect(seen[seen.length - 1].startsWith(before)).toBe(true);

    await ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(10100);
    });
    expect(seen[seen.length - 1]).toBe(`${after} ${clock}`);

    await ReactTestRenderer.act(() => {
      renderer?.unmount();
    });
  });

  test('手動で選んでいるときは、境目を越えても変わらない', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      useTimeOfDayStore.getState().setOverride('night');
      useTimeOfDayStore.getState().setOffsetMs(offsetForClock(new Date(), 5, 59, 50));
      renderer = ReactTestRenderer.create(React.createElement(Probe));
    });
    await ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(10100);
    });
    expect(seen[seen.length - 1]).toBe('night 06:00');
    await ReactTestRenderer.act(() => {
      renderer?.unmount();
    });
  });
});