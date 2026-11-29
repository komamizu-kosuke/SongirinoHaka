/**
 * 時間帯の判定と、自動／手動の切り替えのテスト
 */

import {
  getTimeOfDay,
  resolveTimeOfDay,
} from '../Src/Graveyard/TimeOfDay';
import { useTimeOfDayStore } from '../Src/Store/TimeOfDayStore';

// 端末の時刻の h:m を作る
const at = (h: number, m: number) => new Date(2026, 10, 29, h, m, 0);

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
